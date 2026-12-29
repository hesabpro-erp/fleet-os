import { matchRows } from './match.js';
import { translateText } from './i18n.js';
import { one, all } from './db.js';

export function kpis() {
  const vehicles = one("SELECT count(*) AS n FROM vehicles WHERE status = 'نشطة'").n;
  const today = one("SELECT count(*) AS n FROM shipments WHERE status = 'تم التسليم' AND date(delivered_at) = date('now', 'localtime')").n;
  const win = one(`SELECT count(*) AS n, coalesce(sum(CASE WHEN delivered_at <= promised_at THEN 1 ELSE 0 END), 0) AS ontime
    FROM shipments WHERE status = 'تم التسليم' AND date(delivered_at) >= date('now', 'localtime', '-13 days')`);
  const rate = win.n ? Math.round((win.ontime / win.n) * 100) : 0;
  const pipeline = one("SELECT count(*) AS n FROM shipments WHERE status IN ('جديدة','تم التوزيع','في الطريق')").n;
  const cod = one("SELECT coalesce(sum(amount),0) AS s FROM cash WHERE status = 'معلق'").s;
  return { vehicles, today, rate, pipeline, cod };
}

export function series(days = 14) {
  const rows = all(
    `SELECT d, sum(del) AS del, sum(new_) AS new_ FROM (
       SELECT date(delivered_at) AS d, 1 AS del, 0 AS new_ FROM shipments WHERE status = 'تم التسليم'
       UNION ALL
       SELECT date(created_at) AS d, 0 AS del, 1 AS new_ FROM shipments
     ) GROUP BY d`
  );
  const map = new Map(rows.map((r) => [r.d, r]));
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const hit = map.get(key);
    out.push({ day: key, deliveries: hit ? hit.del : 0, created: hit ? hit.new_ : 0 });
  }
  return out;
}

export function recentActivity(limit = 6) {
  return all(
    `SELECT s.*, c.company, v.type AS vehicle_type, v.plate FROM shipments s
     LEFT JOIN customers c ON c.id = s.customer_id LEFT JOIN vehicles v ON v.id = s.vehicle_id
     ORDER BY CASE s.status WHEN 'في الطريق' THEN 0 WHEN 'تم التوزيع' THEN 1 WHEN 'جديدة' THEN 2 WHEN 'متأخرة' THEN 3 ELSE 4 END, s.id DESC LIMIT ?`, limit
  );
}

export function shipmentList({ status = '', city = '', q = '', limit = 24, offset = 0 } = {}) {
  const where = ['1=1'];
  const params = [];
  if (status) { where.push('s.status = ?'); params.push(status); }
  if (city) { where.push('s.to_city = ?'); params.push(city); }
  const rows = all(
    `SELECT s.*, c.company, d.name AS driver, v.plate, v.type AS vehicle_type FROM shipments s
     LEFT JOIN customers c ON c.id = s.customer_id LEFT JOIN drivers d ON d.id = s.driver_id LEFT JOIN vehicles v ON v.id = s.vehicle_id
     WHERE ${where.join(' AND ')} ORDER BY s.id DESC`, ...params
  );
  // The search compares against what the row prints, in either language, and the
  // count is the number of matches, not the number of rows the page shows.
  const matched = matchRows(rows, q, (v) => translateText(String(v == null ? '' : v), 'en'));
  return { rows: matched.slice(offset, offset + limit), count: matched.length };
}

export function statusMix() {
  return all('SELECT status, count(*) AS n FROM shipments GROUP BY status ORDER BY n DESC');
}

export function shipmentDetail(id) {
  const row = one(
    `SELECT s.*, c.name AS customer, c.company, c.phone AS customer_phone, d.name AS driver, d.phone AS driver_phone,
       v.plate, v.type AS vehicle_type, v.model
     FROM shipments s LEFT JOIN customers c ON c.id = s.customer_id LEFT JOIN drivers d ON d.id = s.driver_id
     LEFT JOIN vehicles v ON v.id = s.vehicle_id WHERE s.id = ?`, id
  );
  if (!row) return null;
  return {
    row,
    stops: all('SELECT * FROM stops WHERE shipment_id = ? ORDER BY seq', id),
    events: all('SELECT * FROM tracking_events WHERE shipment_id = ? ORDER BY at', id),
    pod: one('SELECT * FROM pods WHERE shipment_id = ?', id),
    cash: one('SELECT * FROM cash WHERE shipment_id = ?', id),
  };
}

export function dispatchBoard(limit = 14) {
  return all(
    `SELECT s.*, c.company, d.name AS driver, v.plate FROM shipments s LEFT JOIN customers c ON c.id = s.customer_id
     LEFT JOIN drivers d ON d.id = s.driver_id LEFT JOIN vehicles v ON v.id = s.vehicle_id
     WHERE s.status IN ('جديدة','تم التوزيع') ORDER BY s.id DESC LIMIT ?`, limit
  );
}

export function driverQueue(limit = 12) {
  return all(
    `SELECT s.*, c.company FROM shipments s LEFT JOIN customers c ON c.id = s.customer_id
     WHERE s.status IN ('في الطريق','متأخرة') ORDER BY s.promised_at LIMIT ?`, limit
  );
}

export function trackingFeed(limit = 16) {
  return all(
    `SELECT e.*, s.code, s.to_city, s.status FROM tracking_events e JOIN shipments s ON s.id = e.shipment_id
     WHERE s.status IN ('في الطريق','متأخرة','تم التوزيع') ORDER BY e.at DESC LIMIT ?`, limit
  );
}

export function podList(limit = 16) {
  return all(
    `SELECT p.*, s.code, s.to_city, c.company FROM pods p JOIN shipments s ON s.id = p.shipment_id
     LEFT JOIN customers c ON c.id = s.customer_id ORDER BY p.at DESC LIMIT ?`, limit
  );
}

export function podStats() {
  const delivered = one("SELECT count(*) AS n FROM shipments WHERE status = 'تم التسليم' AND date(delivered_at) >= date('now','localtime','-13 days')").n;
  const signed = one("SELECT count(*) AS n FROM pods").n;
  return { delivered, signed, rate: delivered ? Math.round((signed / delivered) * 100) : 0 };
}

export function cashList(limit = 16) {
  return all(
    `SELECT ca.*, s.code, s.to_city, d.name AS driver FROM cash ca JOIN shipments s ON s.id = ca.shipment_id
     JOIN drivers d ON d.id = ca.driver_id ORDER BY ca.collected_at DESC LIMIT ?`, limit
  );
}

export function cashSummary() {
  const held = one("SELECT coalesce(sum(amount),0) AS s, count(*) AS n FROM cash WHERE status = 'معلق'");
  const got = one("SELECT coalesce(sum(amount),0) AS s FROM cash WHERE status = 'محصل'");
  const byDriver = all(
    `SELECT d.name AS driver, coalesce(sum(ca.amount),0) AS total,
       coalesce(sum(CASE WHEN ca.status = 'معلق' THEN ca.amount ELSE 0 END),0) AS held
     FROM cash ca JOIN drivers d ON d.id = ca.driver_id GROUP BY d.id ORDER BY held DESC LIMIT 8`
  );
  return { held: held.s, heldCount: held.n, collected: got.s, byDriver };
}

export function fleetList({ status = '', limit = 20 } = {}) {
  const where = status ? 'WHERE v.status = ?' : '';
  const params = status ? [status] : [];
  const rows = all(
    `SELECT v.*, d.name AS driver, d.phone AS driver_phone FROM vehicles v LEFT JOIN drivers d ON d.id = v.driver_id
     ${where} ORDER BY v.id`, ...params
  );
  const shown = rows.slice(0, limit);
  shown.total = rows.length;
  return shown;
}

export function fleetMix() {
  return all('SELECT type, count(*) AS n, coalesce(sum(CASE WHEN status = \'نشطة\' THEN 1 ELSE 0 END),0) AS active FROM vehicles GROUP BY type ORDER BY n DESC');
}

export function customersList(limit = 20) {
  return all(
    `SELECT c.*, (SELECT count(*) FROM shipments s WHERE s.customer_id = c.id) AS orders,
       (SELECT coalesce(sum(s.fee),0) FROM shipments s WHERE s.customer_id = c.id) AS spend
     FROM customers c ORDER BY orders DESC LIMIT ?`, limit
  );
}

export function reports() {
  const byCity = all(
    `SELECT to_city AS city, count(*) AS n, coalesce(sum(CASE WHEN delivered_at <= promised_at THEN 1 ELSE 0 END),0) AS ontime
     FROM shipments WHERE status = 'تم التسليم' GROUP BY to_city ORDER BY n DESC`
  );
  const byDriver = all(
    `SELECT d.name AS driver, count(s.id) AS trips,
       coalesce(sum(CASE WHEN s.delivered_at <= s.promised_at THEN 1 ELSE 0 END),0) AS ontime
     FROM shipments s JOIN drivers d ON d.id = s.driver_id WHERE s.status = 'تم التسليم' GROUP BY d.id ORDER BY trips DESC LIMIT 10`
  );
  const byDay = all(
    `SELECT date(delivered_at) AS day, count(*) AS n, coalesce(sum(fee),0) AS fees FROM shipments
     WHERE status = 'تم التسليم' GROUP BY day ORDER BY day DESC LIMIT 8`
  );
  return { byCity, byDriver, byDay };
}

export function platformStats() {
  return {
    drivers: one('SELECT count(*) AS n FROM drivers').n,
    customers: one('SELECT count(*) AS n FROM customers').n,
    vehicles: one('SELECT count(*) AS n FROM vehicles').n,
    shipments: one('SELECT count(*) AS n FROM shipments').n,
    stops: one('SELECT count(*) AS n FROM stops').n,
    events: one('SELECT count(*) AS n FROM tracking_events').n,
    pods: one('SELECT count(*) AS n FROM pods').n,
    fees: one("SELECT coalesce(sum(fee),0) AS s FROM shipments WHERE status = 'تم التسليم'").s,
  };
}

export function driverHome(driverId) {
  const driver = one('SELECT * FROM drivers WHERE id = ?', driverId);
  const queue = all(
    `SELECT s.*, c.company FROM shipments s LEFT JOIN customers c ON c.id = s.customer_id
     WHERE s.driver_id = ? AND s.status IN ('في الطريق','متأخرة','تم التوزيع') ORDER BY s.promised_at LIMIT 5`, driverId
  );
  const done = one("SELECT count(*) AS n FROM shipments WHERE driver_id = ? AND status = 'تم التسليم' AND date(delivered_at) = date('now','localtime')", driverId).n;
  const cash = one("SELECT coalesce(sum(amount),0) AS s FROM cash WHERE driver_id = ? AND status = 'معلق'", driverId).s;
  const vehicle = one('SELECT * FROM vehicles WHERE driver_id = ? LIMIT 1', driverId);
  return { driver, queue, done, cash, vehicle };
}

export function customerHome(customerId) {
  const customer = one('SELECT * FROM customers WHERE id = ?', customerId);
  const live = all(
    `SELECT s.*, d.name AS driver, d.phone AS driver_phone FROM shipments s LEFT JOIN drivers d ON d.id = s.driver_id
     WHERE s.customer_id = ? AND s.status IN ('في الطريق','متأخرة','تم التوزيع') ORDER BY s.promised_at LIMIT 3`, customerId
  );
  const history = all('SELECT * FROM shipments WHERE customer_id = ? ORDER BY id DESC LIMIT 5', customerId);
  const spend = one("SELECT coalesce(sum(fee),0) AS s FROM shipments WHERE customer_id = ? AND status = 'تم التسليم'", customerId).s;
  return { customer, live, history, spend };
}
