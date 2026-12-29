import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
export const DB_PATH = process.env.FLEET_DB || path.join(DB_DIR, 'fleet.db');

fs.mkdirSync(DB_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','driver','customer')),
  job_title TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  driver_id INTEGER,
  customer_id INTEGER REFERENCES customers(id)
);

CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL,
  plate TEXT NOT NULL,
  type TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL,
  capacity_kg INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('نشطة','صيانة','متوقفة')),
  driver_id INTEGER,
  odometer INTEGER NOT NULL DEFAULT 0,
  last_service TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS drivers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  license_no TEXT NOT NULL,
  rating REAL NOT NULL DEFAULT 4.6,
  trips INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('متاح','في رحلة','إجازة')),
  city TEXT NOT NULL,
  joined_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  orders_count INTEGER NOT NULL DEFAULT 0,
  balance INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS shipments (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL,
  customer_id INTEGER NOT NULL,
  vehicle_id INTEGER,
  driver_id INTEGER,
  from_city TEXT NOT NULL,
  to_city TEXT NOT NULL,
  address TEXT NOT NULL,
  parcels INTEGER NOT NULL DEFAULT 1,
  weight_kg INTEGER NOT NULL DEFAULT 1,
  cod_amount INTEGER NOT NULL DEFAULT 0,
  fee INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('جديدة','تم التوزيع','في الطريق','تم التسليم','مرتجع','متأخرة')),
  promised_at TEXT NOT NULL,
  delivered_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stops (
  id INTEGER PRIMARY KEY,
  shipment_id INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('منتظرة','تمت','فشلت')),
  eta TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tracking_events (
  id INTEGER PRIMARY KEY,
  shipment_id INTEGER NOT NULL,
  at TEXT NOT NULL,
  label TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pods (
  id INTEGER PRIMARY KEY,
  shipment_id INTEGER NOT NULL,
  signed_by TEXT NOT NULL,
  at TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS cash (
  id INTEGER PRIMARY KEY,
  shipment_id INTEGER NOT NULL,
  driver_id INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('محصل','معلق')),
  collected_at TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

export function isSeeded() {
  try {
    const row = db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='shipments'").get();
    if (!row || !row.n) return false;
    return db.prepare('SELECT count(*) AS n FROM shipments').get().n > 0;
  } catch {
    return false;
  }
}

db.exec(SCHEMA);

export function one(sql, ...params) {
  return db.prepare(sql).get(...params);
}

export function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

export function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

export function getSetting(key, fallback = '') {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}
