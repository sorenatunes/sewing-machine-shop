import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ADMIN_EMAIL = 'admin@acdc.test';

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return { salt, hash: scryptSync(password, salt, 64).toString('hex') };
}

export function verifyPassword(password, salt, expected) {
  const actual = Buffer.from(hashPassword(password, salt).hash, 'hex');
  return timingSafeEqual(actual, Buffer.from(expected, 'hex'));
}

export function openDatabase(dataDir) {
  mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(join(dataDir, 'shop.db'));
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      salt          TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'customer',
      phone         TEXT NOT NULL DEFAULT '',
      address       TEXT NOT NULL DEFAULT '',
      postcode      TEXT NOT NULL DEFAULT '',
      city          TEXT NOT NULL DEFAULT '',
      country       TEXT NOT NULL DEFAULT 'NL',
      created_at    TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token      TEXT PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id),
      model      TEXT NOT NULL,
      color      TEXT NOT NULL,
      trim       TEXT NOT NULL,
      quantity   INTEGER NOT NULL,
      unit_price INTEGER NOT NULL,
      total      INTEGER NOT NULL,
      name       TEXT NOT NULL,
      phone      TEXT NOT NULL,
      address    TEXT NOT NULL,
      postcode   TEXT NOT NULL,
      city       TEXT NOT NULL,
      country    TEXT NOT NULL,
      note       TEXT NOT NULL DEFAULT '',
      lang       TEXT NOT NULL,
      status     TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL,
      extras     TEXT NOT NULL DEFAULT '[]'
    );
  `);
  // Databases made before accessories existed get the new column; their orders stay as they were.
  if (!db.prepare("SELECT 1 FROM pragma_table_info('orders') WHERE name = 'extras'").get()) {
    db.exec("ALTER TABLE orders ADD COLUMN extras TEXT NOT NULL DEFAULT '[]'");
  }
  seedAdmin(db, dataDir);
  return db;
}

// Creates the admin account on first start. No password is stored in the source code.
function seedAdmin(db, dataDir) {
  if (db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()) return;
  const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString('base64url');
  const { salt, hash } = hashPassword(password);
  db.prepare(
    "INSERT INTO users (name, email, password_hash, salt, role, created_at) VALUES ('Admin', ?, ?, ?, 'admin', ?)",
  ).run(ADMIN_EMAIL, hash, salt, new Date().toISOString());
  const file = join(dataDir, 'admin-login.txt');
  writeFileSync(file, `email:    ${ADMIN_EMAIL}\npassword: ${password}\n`);
  console.log(`Admin account created. Login details are in ${file}`);
}
