import { db, one } from './db.js';
import { hashPassword } from './auth.js';
import { isoDay } from './format.js';

function lcg(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const rnd = lcg(88120261);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

const FIRST = ['أحمد', 'محمود', 'مصطفى', 'كريم', 'هشام', 'عمرو', 'سيف', 'ياسين', 'إسلام', 'طارق', 'شريف', 'وليد', 'منى', 'هبة', 'سارة', 'نورهان', 'دعاء', 'رانيا', 'ياسمين', 'مروة'];
const LAST = ['شعبان', 'الزيات', 'الطحاوي', 'عطية', 'السدوسي', 'بدوي', 'منصور', 'سليم', 'الشريف', 'الجندي', 'فؤاد', 'رمضان', 'النجار', 'الشرقاوي', 'قنديل', 'حمودة'];
const name = () => `${pick(FIRST)} ${pick(LAST)}`;
const phone = () => `01${pick(['0', '1', '2', '5'])}${int(10000000, 99999999)}`;

const CITIES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'أسيوط', 'المنصورة', 'طنطا', 'الأقصر', 'بورسعيد', 'الإسماعيلية', 'أسوان'];
const DISTRICTS = ['المعادي', 'مدينة نصر', 'الدقي', 'المهندسين', 'سموحة', 'المنصورة الجديدة', 'حي غرب', 'الزهور', 'الشيخ زايد', 'التجمع الخامس', 'طنطا الجديدة', 'الأربعين'];
const VEHICLE_TYPES = ['موتوسيكل', 'فان', 'نقل', 'تريلا', 'مبرد'];
const MODELS = {
  'موتوسيكل': ['هوندا سكوتر', 'بجاج بوكسر', 'سوزوكي أكسس'],
  'فان': ['تويوتا هايس', 'كيا كارجو', 'شيفروليه N300'],
  'نقل': ['إيسوزو NPR', 'ميتسوبيشي كانتر', 'جاك 3 طن'],
  'تريلا': ['مرسيدس أكتروس', 'فولفو FH', 'مان TGS'],
  'مبرد': ['إيسوزو مبرد', 'تويوتا دينا مبرد'],
};
const COMPANIES = ['سوق الخضار', 'صيدليات النور', 'بيت الأثاث', 'ماركت الأسرة', 'مخبز السنابل', 'تكنو ستور', 'دار الكتب', 'ورشة الإلكترونيات', 'مصنع الحلويات', 'شركة الأدوية'];
const STATUS_DELIVERED = 'تم التسليم';

export function seed() {
  db.exec(`DELETE FROM cash; DELETE FROM pods; DELETE FROM tracking_events; DELETE FROM stops; DELETE FROM shipments;
    DELETE FROM customers; DELETE FROM drivers; DELETE FROM vehicles; DELETE FROM users; DELETE FROM settings;`);
  db.exec('BEGIN');

  // ---------------------------------------------------------------- users
  const insUser = db.prepare('INSERT INTO users (id, name, email, password_hash, role, job_title, phone, driver_id, customer_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');

  // ---------------------------------------------------------------- drivers
  const insDriver = db.prepare('INSERT INTO drivers (id, name, phone, license_no, rating, trips, status, city, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const DRIVERS = 92;
  insDriver.run(1, 'كريم شعبان', '01122334455', 'LIC-44120', 4.9, 0, 'في رحلة', 'القاهرة', isoDay(-820));
  for (let i = 2; i <= DRIVERS; i++) {
    insDriver.run(i, name(), phone(), `LIC-${44000 + i * 7}`, 4.2 + Math.round(rnd() * 8) / 10, int(120, 1900), pick(['متاح', 'متاح', 'في رحلة', 'إجازة']), pick(CITIES), isoDay(-int(60, 1500)));
  }

  // ---------------------------------------------------------------- vehicles
  const insVehicle = db.prepare('INSERT INTO vehicles (id, code, plate, type, model, year, capacity_kg, status, driver_id, odometer, last_service, photo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const VEHICLES = 78;
  const ACTIVE = 64;
  const PHOTO_BY_TYPE = { 'فان': 'v-van.jpg', 'نقل': 'v-truck.jpg', 'موتوسيكل': 'v-moto.jpg' };
  for (let i = 1; i <= VEHICLES; i++) {
    const type = VEHICLE_TYPES[i % VEHICLE_TYPES.length];
    const status = i <= ACTIVE ? 'نشطة' : i <= ACTIVE + 9 ? 'صيانة' : 'متوقفة';
    insVehicle.run(
      i, `VH-${100 + i}`, `${pick(['أ ب ج', 'س ص ع', 'ط ق ك', 'م ن ه'])} ${int(1000, 9999)}`, type, pick(MODELS[type]),
      int(2016, 2025), type === 'موتوسيكل' ? 40 : type === 'فان' ? 1200 : type === 'نقل' ? 3500 : type === 'تريلا' ? 22000 : 1800,
      status, status === 'نشطة' ? i : null, int(24000, 320000), isoDay(-int(3, 120)),
      i <= 3 ? PHOTO_BY_TYPE[type] || '' : ''
    );
  }
  db.exec('UPDATE drivers SET trips = (SELECT count(*) FROM vehicles WHERE vehicles.driver_id = drivers.id) * 40 + trips');

  // ---------------------------------------------------------------- customers
  const insCustomer = db.prepare('INSERT INTO customers (id, name, company, phone, city, orders_count, balance) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const CUSTOMERS = 240;
  for (let i = 1; i <= CUSTOMERS; i++) {
    insCustomer.run(i, i === 1 ? 'سارة عطية' : name(), i === 1 ? 'ماركت الأسرة' : `${pick(COMPANIES)} ${pick(['- فرع', 'للبيع', 'ش.م.م', ''])}`.trim(), phone(), pick(CITIES), 0, 0);
  }

  // Users reference a driver and a customer row, so they are created after both exist.
  // (The FK on users.customer_id is enforced on a fresh database.)
  insUser.run(1, 'هشام الشريف', 'admin@fleetos.app', hashPassword('admin1234'), 'admin', 'مدير الحركة', '01004452211', null, null);
  insUser.run(2, 'كريم شعبان', 'driver@fleetos.app', hashPassword('driver1234'), 'driver', 'سائق توصيل', '01122334455', 1, null);
  insUser.run(3, 'سارة عطية', 'customer@fleetos.app', hashPassword('client1234'), 'customer', 'مسؤولة شحن', '01233445566', null, 1);

  // ---------------------------------------------------------------- shipments
  const insShip = db.prepare(`INSERT INTO shipments (id, code, customer_id, vehicle_id, driver_id, from_city, to_city, address, parcels, weight_kg, cod_amount, fee, status, promised_at, delivered_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insStop = db.prepare('INSERT INTO stops (shipment_id, seq, address, city, status, eta) VALUES (?, ?, ?, ?, ?, ?)');
  const insEvent = db.prepare('INSERT INTO tracking_events (shipment_id, at, label, note) VALUES (?, ?, ?, ?)');
  const insPod = db.prepare('INSERT INTO pods (shipment_id, signed_by, at, note) VALUES (?, ?, ?, ?)');
  const insCash = db.prepare('INSERT INTO cash (shipment_id, driver_id, amount, status, collected_at) VALUES (?, ?, ?, ?, ?)');

  // deliveries per day for the last 14 days (index 0 = 13 days ago, last = today)
  const PER_DAY = [168, 176, 191, 205, 198, 172, 210, 186, 199, 213, 204, 218, 226, 213];
  const deliveredTotal = PER_DAY.reduce((a, b) => a + b, 0);
  const lateTarget = Math.round(deliveredTotal * 0.04);
  let lateLeft = lateTarget;

  let id = 1;
  let cashId = 1;
  const stamp = (dayOffset, h, m) => `${isoDay(dayOffset)} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;

  for (let d = 13; d >= 0; d--) {
    const count = PER_DAY[13 - d];
    for (let k = 0; k < count; k++) {
      const customerId = int(1, CUSTOMERS);
      const vehicleId = int(1, ACTIVE);
      const driverId = int(1, DRIVERS);
      const from = pick(CITIES);
      let to = pick(CITIES);
      if (to === from) to = CITIES[(CITIES.indexOf(from) + 3) % CITIES.length];
      const parcels = int(1, 18);
      const cod = rnd() < 0.42 ? int(150, 4800) : 0;
      const fee = Math.round((60 + parcels * 18 + int(0, 220)) / 5) * 5;
      const promisedHour = int(10, 19);
      const late = lateLeft > 0 && rnd() < 0.09;
      if (late) lateLeft--;
      const deliveredHour = late ? Math.min(22, promisedHour + int(2, 4)) : promisedHour - (rnd() < 0.5 ? 0 : 1);
      insShip.run(id, String(5820 + id), customerId, vehicleId, driverId, from, to, `${pick(DISTRICTS)} — شارع ${int(2, 40)}`, parcels,
        parcels * int(3, 9), cod, fee, STATUS_DELIVERED, stamp(-d, promisedHour, 0), stamp(-d, deliveredHour, late ? int(1, 59) : 0), stamp(-d - 1, 20, 0));
      insStop.run(id, 1, `${pick(DISTRICTS)} — مخزن التجميع`, from, 'تمت', stamp(-d - 1, 21, 30));
      insStop.run(id, 2, `${pick(DISTRICTS)} — شارع ${int(2, 40)}`, to, 'تمت', stamp(-d, promisedHour - 1, 0));
      insEvent.run(id, stamp(-d - 1, 20, 10), 'تم إنشاء الشحنة', 'استلام من العميل');
      insEvent.run(id, stamp(-d - 1, 21, 40), 'خرجت من المخزن', from);
      insEvent.run(id, stamp(-d, promisedHour - 2, 15), 'في الطريق', to);
      insEvent.run(id, stamp(-d, deliveredHour, 5), 'تم التسليم', late ? 'تسليم متأخر عن الموعد' : 'في الموعد');
      if (rnd() < 0.93) insPod.run(id, name(), stamp(-d, deliveredHour, 10), 'توقيع المستلم على استلام الشحنة');
      if (cod > 0) {
        insCash.run(id, driverId, cod, d === 0 && rnd() < 0.5 ? 'معلق' : 'محصل', d === 0 && rnd() < 0.5 ? null : stamp(-d, deliveredHour, 20));
        cashId++;
      }
      id++;
    }
  }

  // live pipeline: new, dispatched, on the road, returned, late — interleaved so the
  // newest ids (top of the list) show a realistic mix, and promised times make sense
  const HOUR = new Date().getHours();
  const PIPELINE = [['جديدة', 45], ['تم التوزيع', 60], ['في الطريق', 140], ['مرتجع', 38], ['متأخرة', 22]];
  const promise = {
    'جديدة': () => stamp(1, int(11, 17), 0),
    'تم التوزيع': () => stamp(0, Math.min(20, Math.max(HOUR + 2, 12)), 0),
    'في الطريق': () => stamp(0, Math.min(21, Math.max(HOUR + 1, 11)), 0),
    'مرتجع': () => stamp(-1, int(12, 18), 0),
    'متأخرة': () => stamp(0, Math.max(9, HOUR - 4), 0),
  };
  const queue = [];
  const maxCount = Math.max(...PIPELINE.map(([, n]) => n));
  for (let i = 0; i < maxCount; i++) {
    for (const [status, count] of PIPELINE) if (i < count) queue.push(status);
  }
  // deterministic shuffle so newest ids show a mix of statuses, not one block
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  for (const status of queue) {
    const customerId = int(1, CUSTOMERS);
    const vehicleId = int(1, ACTIVE);
    const driverId = int(1, DRIVERS);
    const from = pick(CITIES);
    let to = pick(CITIES);
    if (to === from) to = CITIES[(CITIES.indexOf(from) + 2) % CITIES.length];
    const parcels = int(1, 12);
    const cod = rnd() < 0.45 ? int(150, 3600) : 0;
    const promised = promise[status]();
    insShip.run(id, String(5820 + id), customerId, vehicleId, driverId, from, to, `${pick(DISTRICTS)} — شارع ${int(2, 40)}`, parcels,
      parcels * int(3, 9), cod, Math.round((60 + parcels * 18 + int(0, 180)) / 5) * 5, status,
      promised, null, stamp(0, int(7, Math.max(8, Math.min(HOUR, 11))), int(0, 59)));
    insStop.run(id, 1, `${pick(DISTRICTS)} — مخزن التجميع`, from, 'تمت', stamp(0, 8, 30));
    insStop.run(id, 2, `${pick(DISTRICTS)} — شارع ${int(2, 40)}`, to, 'منتظرة', promised);
    insEvent.run(id, stamp(0, 7, 40), 'تم إنشاء الشحنة', 'استلام من العميل');
    if (status !== 'جديدة') insEvent.run(id, stamp(0, 9, 10), 'تم التوزيع على السائق', `السائق رقم ${driverId}`);
    if (status === 'في الطريق' || status === 'متأخرة') insEvent.run(id, stamp(0, 11, 25), 'في الطريق', to);
    id++;
  }

  db.exec('UPDATE customers SET orders_count = (SELECT count(*) FROM shipments WHERE shipments.customer_id = customers.id)');
  db.exec(`UPDATE customers SET balance = coalesce((SELECT sum(cod_amount) FROM shipments WHERE shipments.customer_id = customers.id AND shipments.status = 'تم التسليم' AND shipments.id IN (SELECT shipment_id FROM cash WHERE status = 'معلق')), 0)`);

  const insSet = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
  insSet.run('base_fee', '60');
  insSet.run('per_parcel', '18');
  insSet.run('free_km', '10');
  insSet.run('support_phone', '0100 445 2211');
  insSet.run('support_email', 'support@fleetos.app');
  insSet.run('support_hours', 'يوميًا من ٨ ص إلى ١٠ م');
  insSet.run('footer_note', 'كل الحقوق محفوظة.');
  insSet.run('warehouse_address', 'المنطقة الصناعية الأولى، ٦ أكتوبر، الجيزة');

  db.exec('COMMIT');
}
