import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { openDatabase } from '../server/db.js';

const dataDir = mkdtempSync(join(tmpdir(), 'acdc-shop-'));
const adminPassword = 'test-only-admin-password';
let server;
let base;

before(async () => {
  server = spawn(process.execPath, [fileURLToPath(new URL('../server/server.js', import.meta.url))], {
    env: { ...process.env, PORT: '0', DATA_DIR: dataDir, ADMIN_PASSWORD: adminPassword },
  });
  base = await new Promise((resolve, reject) => {
    server.stdout.on('data', (chunk) => {
      const match = /http:\/\/localhost:(\d+)/.exec(chunk);
      if (match) resolve(`http://127.0.0.1:${match[1]}`);
    });
    server.on('exit', (code) => reject(new Error(`server exited with ${code}`)));
  });
});

after(async () => {
  await new Promise((resolve) => { server.on('exit', resolve); server.kill(); });
  rmSync(dataDir, { recursive: true, force: true });
});

function client() {
  let cookie = '';
  return async (path, method = 'GET', body) => {
    const response = await fetch(base + path, {
      method,
      headers: { cookie, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie;
    const type = response.headers.get('content-type') ?? '';
    return { status: response.status, data: type.includes('json') ? await response.json() : await response.text() };
  };
}

const order = {
  model: 'wilhelmina', color: '#1F4D3A', trim: 'gold', quantity: 2, lang: 'de',
  name: 'Test Kunde', phone: '0123', address: 'Teststraße 1', postcode: '12345', city: 'Berlin', country: 'DE',
};

test('customer can register and order; admin sees who ordered what', async () => {
  const customer = client();
  const account = { name: 'Test Kunde', email: 'Kunde@example.com', password: 'long-enough-pw' };
  assert.equal((await customer('/api/register', 'POST', account)).status, 200);
  assert.equal((await client()('/api/register', 'POST', account)).data.error, 'email_taken');

  // A price sent by the browser is ignored.
  const placed = await customer('/api/orders', 'POST', { ...order, unit_price: 1, total: 1 });
  assert.equal(placed.status, 200);
  const [own] = (await customer('/api/orders')).data.orders;
  assert.equal(own.total, 2 * 89900);
  assert.equal(own.color, '#1f4d3a');

  assert.equal((await customer('/api/admin/orders')).status, 403);
  assert.equal((await customer('/api/admin/customers')).status, 403);

  const admin = client();
  await admin('/api/login', 'POST', { email: 'admin@acdc.test', password: adminPassword });
  const [seen] = (await admin('/api/admin/orders')).data.orders;
  assert.equal(seen.customer_email, 'kunde@example.com');
  assert.equal(seen.model, 'wilhelmina');
  const { customers } = (await admin('/api/admin/customers')).data;
  assert.equal(customers.length, 1);
  assert.equal(customers[0].order_count, 1);
  assert.equal(customers[0].city, 'Berlin');

  assert.equal((await admin(`/api/admin/orders/${seen.id}`, 'PATCH', { status: 'shipped' })).status, 200);
  assert.equal((await customer('/api/orders')).data.orders[0].status, 'shipped');

  await customer('/api/logout', 'POST');
  assert.equal((await customer('/api/orders')).status, 401);
});

test('accessories are priced from the catalogue and listed on the order', async () => {
  const customer = client();
  await customer('/api/register', 'POST', { name: 'C', email: 'c@example.com', password: 'long-enough-pw' });

  const placed = await customer('/api/orders', 'POST', { ...order, quantity: 1, extras: { oil: 2, cover: 1 } });
  assert.equal(placed.status, 200);
  const [own] = (await customer('/api/orders')).data.orders;
  assert.equal(own.total, 89900 + 2 * 595 + 3200);
  assert.deepEqual(own.extras, [{ id: 'oil', quantity: 2, price: 595 }, { id: 'cover', quantity: 1, price: 3200 }]);

  for (const extras of [{ unknown: 1 }, { oil: 0 }, { oil: 11 }, { oil: 1.5 }, { __proto__x: 1 }, ['oil'], 'oil']) {
    assert.equal((await customer('/api/orders', 'POST', { ...order, extras })).status, 400, JSON.stringify(extras));
  }
});

test('an older database gets the accessories column without losing orders', () => {
  const directory = mkdtempSync(join(tmpdir(), 'acdc-old-'));
  const old = new DatabaseSync(join(directory, 'shop.db'));
  old.exec("CREATE TABLE orders (id INTEGER PRIMARY KEY, total INTEGER); INSERT INTO orders (total) VALUES (123)");
  old.close();

  process.env.ADMIN_PASSWORD = adminPassword;
  const upgraded = openDatabase(directory);
  assert.deepEqual({ ...upgraded.prepare('SELECT total, extras FROM orders').get() }, { total: 123, extras: '[]' });
  upgraded.close();
  rmSync(directory, { recursive: true, force: true });
});

test('invalid requests are refused', async () => {
  const guest = client();
  assert.equal((await guest('/api/orders', 'POST', order)).status, 401);
  assert.equal((await guest('/api/admin/orders')).status, 401);
  assert.equal((await guest('/api/login', 'POST', { email: 'admin@acdc.test', password: 'wrong' })).status, 401);
  assert.equal((await guest('/api/register', 'POST', { name: 'x', email: 'x@example.com', password: 'short' })).data.error, 'weak_password');

  await guest('/api/register', 'POST', { name: 'B', email: 'b@example.com', password: 'long-enough-pw' });
  for (const bad of [{ quantity: 0 }, { quantity: 1.5 }, { color: 'red' }, { model: 'x' }, { city: '' }]) {
    assert.equal((await guest('/api/orders', 'POST', { ...order, ...bad })).status, 400, JSON.stringify(bad));
  }
});

test('static files are served, files outside public are not', async () => {
  const guest = client();
  assert.equal((await guest('/')).status, 200);
  assert.equal((await guest('/vendor/three.module.js')).status, 200);
  assert.equal((await guest('/..%2fserver%2fdb.js')).status, 404);
  assert.equal((await guest('/%2e%2e/server/db.js')).status, 404);
});
