import { createServer } from 'node:http';
import { randomBytes, createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, hashPassword, verifyPassword } from './db.js';
import {
  ACCESSORIES, COUNTRIES, MAX_QUANTITY, STATUSES, findAccessory, findModel, findTrim, isHexColor,
} from '../public/js/catalog.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const PORT = Number(process.env.PORT ?? 3000);
const DATA_DIR = process.env.DATA_DIR || join(ROOT, 'data');
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const db = openDatabase(DATA_DIR);

class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

// ---------- helpers ----------

async function readJson(req) {
  // Requiring JSON blocks cross-site HTML form posts (CSRF), together with SameSite cookies.
  if (!req.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'invalid_input');
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 10_000) throw new HttpError(413, 'invalid_input');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body && typeof body === 'object') return body;
  } catch { /* handled below */ }
  throw new HttpError(400, 'invalid_input');
}

function text(value, max, { required = true } = {}) {
  const result = typeof value === 'string' ? value.trim() : '';
  if ((required && !result) || result.length > max) throw new HttpError(400, 'invalid_input');
  return result;
}

// Accessories arrive as { id: quantity }. Prices always come from the catalogue.
function extraLines(extras = {}) {
  if (!extras || typeof extras !== 'object' || Array.isArray(extras)) throw new HttpError(400, 'invalid_input');
  for (const [id, quantity] of Object.entries(extras)) {
    if (!findAccessory(id) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      throw new HttpError(400, 'invalid_input');
    }
  }
  return ACCESSORIES.filter((item) => Object.hasOwn(extras, item.id))
    .map((item) => ({ id: item.id, quantity: extras[item.id], price: item.price }));
}

const readOrders = (rows) => rows.map((order) => ({ ...order, extras: JSON.parse(order.extras) }));

const tokenHash = (token) => createHash('sha256').update(token).digest('hex');
const cookieToken = (req) => /(?:^|;\s*)session=([\w-]+)/.exec(req.headers.cookie ?? '')?.[1];

function currentUser(req) {
  const token = cookieToken(req);
  if (!token) return null;
  return db.prepare(
    `SELECT u.id, u.name, u.email, u.role, u.phone, u.address, u.postcode, u.city, u.country
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires_at > ?`,
  ).get(tokenHash(token), Date.now()) ?? null;
}

function requireUser(req, role) {
  const user = currentUser(req);
  if (!user) throw new HttpError(401, 'login_required');
  if (role && user.role !== role) throw new HttpError(403, 'forbidden');
  return user;
}

function startSession(res, userId) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
    .run(tokenHash(token), userId, Date.now() + SESSION_MS);
  res.setHeader('Set-Cookie', `session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MS / 1000}`);
}

// Slows down password guessing: 10 failures per address per 15 minutes.
const failures = new Map();
function checkRateLimit(ip) {
  const entry = failures.get(ip);
  if (entry && entry.until > Date.now() && entry.count >= 10) throw new HttpError(429, 'too_many_attempts');
}
function recordFailure(ip) {
  const entry = failures.get(ip);
  if (!entry || entry.until <= Date.now()) failures.set(ip, { count: 1, until: Date.now() + 15 * 60 * 1000 });
  else entry.count += 1;
}

// ---------- API ----------

const routes = [
  ['GET', /^\/api\/me$/, (req) => ({ user: currentUser(req) })],

  ['POST', /^\/api\/register$/, async (req, res) => {
    const body = await readJson(req);
    const name = text(body.name, 100);
    const email = text(body.email, 200).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'invalid_email');
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8 || password.length > 200) throw new HttpError(400, 'weak_password');
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw new HttpError(409, 'email_taken');
    const { salt, hash } = hashPassword(password);
    const { lastInsertRowid } = db.prepare(
      'INSERT INTO users (name, email, password_hash, salt, created_at) VALUES (?, ?, ?, ?, ?)',
    ).run(name, email, hash, salt, new Date().toISOString());
    startSession(res, Number(lastInsertRowid));
    return { ok: true };
  }],

  ['POST', /^\/api\/login$/, async (req, res) => {
    const ip = req.socket.remoteAddress;
    checkRateLimit(ip);
    const body = await readJson(req);
    const email = text(body.email, 200).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password || password.length > 200) throw new HttpError(400, 'invalid_input');
    const user = db.prepare('SELECT id, salt, password_hash FROM users WHERE email = ?').get(email);
    if (!user || !verifyPassword(password, user.salt, user.password_hash)) {
      recordFailure(ip);
      throw new HttpError(401, 'wrong_credentials');
    }
    startSession(res, user.id);
    return { ok: true };
  }],

  ['POST', /^\/api\/logout$/, (req, res) => {
    const token = cookieToken(req);
    if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(tokenHash(token));
    res.setHeader('Set-Cookie', 'session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
    return { ok: true };
  }],

  ['POST', /^\/api\/orders$/, async (req) => {
    const user = requireUser(req, 'customer');
    const body = await readJson(req);
    const model = findModel(body.model);
    const quantity = body.quantity;
    if (!model || !findTrim(body.trim) || !isHexColor(body.color)
      || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY
      || !COUNTRIES.includes(body.country) || !['nl', 'de', 'en'].includes(body.lang)) {
      throw new HttpError(400, 'invalid_input');
    }
    const shipping = {
      name: text(body.name, 100),
      phone: text(body.phone, 40),
      address: text(body.address, 200),
      postcode: text(body.postcode, 20),
      city: text(body.city, 100),
      country: body.country,
    };
    const note = text(body.note, 500, { required: false });
    const extras = extraLines(body.extras);
    // The price always comes from the catalogue, never from the browser.
    const total = extras.reduce((sum, line) => sum + line.price * line.quantity, model.price * quantity);
    const { lastInsertRowid } = db.prepare(
      `INSERT INTO orders (user_id, model, color, trim, quantity, unit_price, total,
         name, phone, address, postcode, city, country, note, lang, created_at, extras)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(user.id, model.id, body.color.toLowerCase(), body.trim, quantity, model.price, total,
      shipping.name, shipping.phone, shipping.address, shipping.postcode, shipping.city, shipping.country,
      note, body.lang, new Date().toISOString(), JSON.stringify(extras));
    db.prepare('UPDATE users SET phone = ?, address = ?, postcode = ?, city = ?, country = ? WHERE id = ?')
      .run(shipping.phone, shipping.address, shipping.postcode, shipping.city, shipping.country, user.id);
    return { id: Number(lastInsertRowid) };
  }],

  ['GET', /^\/api\/orders$/, (req) => {
    const user = requireUser(req);
    return { orders: readOrders(db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(user.id)) };
  }],

  ['GET', /^\/api\/admin\/orders$/, (req) => {
    requireUser(req, 'admin');
    return {
      orders: readOrders(db.prepare(
        `SELECT o.*, u.name AS customer_name, u.email AS customer_email
           FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.id DESC`,
      ).all()),
    };
  }],

  ['GET', /^\/api\/admin\/customers$/, (req) => {
    requireUser(req, 'admin');
    return {
      customers: db.prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.address, u.postcode, u.city, u.country, u.created_at,
                COUNT(o.id) AS order_count,
                COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total END), 0) AS spent
           FROM users u LEFT JOIN orders o ON o.user_id = u.id
          WHERE u.role = 'customer' GROUP BY u.id ORDER BY u.id DESC`,
      ).all(),
    };
  }],

  ['PATCH', /^\/api\/admin\/orders\/(\d+)$/, async (req, res, [, id]) => {
    requireUser(req, 'admin');
    const { status } = await readJson(req);
    if (!STATUSES.includes(status)) throw new HttpError(400, 'invalid_input');
    const { changes } = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, Number(id));
    if (!changes) throw new HttpError(404, 'not_found');
    return { ok: true };
  }],
];

// ---------- server ----------

async function serveStatic(req, res, pathname) {
  const file = resolve(PUBLIC, `.${pathname === '/' ? '/index.html' : pathname}`);
  if (!file.startsWith(PUBLIC + sep) || !TYPES[extname(file)]) throw new HttpError(404, 'not_found');
  let content;
  try {
    content = await readFile(file);
  } catch {
    throw new HttpError(404, 'not_found');
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)], 'Cache-Control': 'no-cache' });
  res.end(content);
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (!pathname.startsWith('/api/')) {
      if (req.method !== 'GET') throw new HttpError(405, 'not_found');
      await serveStatic(req, res, pathname);
      return;
    }
    for (const [method, pattern, handler] of routes) {
      const match = req.method === method && pattern.exec(pathname);
      if (!match) continue;
      const result = await handler(req, res, match);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(result));
      return;
    }
    throw new HttpError(404, 'not_found');
  } catch (error) {
    if (!(error instanceof HttpError)) console.error(error);
    res.writeHead(error.status ?? 500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: error.code && error.status ? error.code : 'server_error' }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`AC/DC is running on http://localhost:${server.address().port}`);
});
