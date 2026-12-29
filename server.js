import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { one, all, run, getSetting, isSeeded } from './src/db.js';
import { seed } from './src/seed.js';
import { verifyPassword, signSession, readSession } from './src/auth.js';
import * as q from './src/queries.js';
import { getLang } from './src/views/layout.js';
import { landingPage } from './src/views/landing.js';
import { loginPage } from './src/views/login.js';
import * as app from './src/views/app.js';
import { driverAppPage, customerAppPage } from './src/views/mobile.js';
import { langFromReq } from './src/i18n.js';
import { setLang as setShellLang } from './src/views/layout.js';
import { hashPassword } from './src/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 3500);

if (!isSeeded()) {
  seed();
  console.log('seeded demo database');
}

run("UPDATE tracking_events SET note = trim(replace(replace(note,'متجهة إلى ',''),'من ','')) WHERE note LIKE 'متجهة إلى %' OR note LIKE 'من %'"); // note_prefix_cleanup
// the demo-data footer line is gone from every surface; clean existing databases too
run("UPDATE settings SET value = 'كل الحقوق محفوظة.' WHERE key = 'footer_note' AND value LIKE '%تجريبية%'"); // footer_note_migrated

const MIME = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8',
};

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function currentUser(req) {
  const token = parseCookies(req.headers.cookie || '').fl_session;
  const session = readSession(token);
  if (!session) return null;
  return one('SELECT * FROM users WHERE id = ?', session.uid) || null;
}

const VEHICLE_STATUS = ['نشطة', 'صيانة', 'متوقفة'];
const VEHICLE_TYPES = ['موتوسيكل', 'فان', 'نقل', 'تريلا', 'مبرد'];
const SHIPMENT_STATUS = ['جديدة', 'تم التوزيع', 'في الطريق', 'متأخرة', 'مرتجع', 'تم التسليم'];
const CASH_STATUS = ['معلق', 'محصل'];

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => resolve(new URLSearchParams(raw)));
    req.on('error', reject);
  });
}

function redirect(res, location, headers = {}) {
  res.writeHead(302, { Location: location, ...headers });
  res.end();
}

let LAST_LANG_COOKIE = null;

function errorShell(status, mark) {
  const en = getLang() === 'en';
  const dir = en ? 'ltr' : 'rtl';
  const title = status === 404 ? (en ? 'Page not found' : 'الصفحة غير موجودة') : (en ? 'Something went wrong' : 'خطأ غير متوقع');
  const body = status === 404
    ? (en ? 'This link does not exist or has moved. Start again from the home page.' : 'الرابط ده مش موجود أو اتنقل. ارجع للرئيسية وابدأ من هناك.')
    : (en ? 'That did not go through. Try again, and contact support if it keeps happening.' : 'العملية ما تمتش. جرّب تاني، ولو المشكلة كررت كلّم الدعم.');
  return `<!doctype html><html lang="${en ? 'en' : 'ar'}" dir="${dir}"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>body{font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:#f6f8fc;color:#0f172a;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}
.box{background:#fff;border:1px solid #e3e9f1;border-radius:16px;padding:28px 32px;max-width:460px;text-align:center;box-shadow:0 18px 40px rgba(15,23,42,.08)}
.mark{display:flex;justify-content:center;margin-bottom:14px}
h1{font-size:20px;margin:0 0 8px}p{margin:0;color:#475569;line-height:1.7;font-size:14px}
a{display:inline-block;margin-top:18px;color:#0f766e;font-weight:600;text-decoration:none}</style></head>
<body><div class="box"><div class="mark">${mark}</div><h1>${title}</h1>
<p>${body}</p>
<a href="/">${en ? 'Back to home' : 'رجوع للرئيسية'}</a></div></body></html>`;
}

const ERROR_MARK = `<svg width="44" height="44" viewBox="0 0 48 48" role="img" aria-label="Fleet OS"><rect width="48" height="48" rx="11" fill="#171717"/><path d="M10 33V17h17v16" fill="none" stroke="#e2621b" stroke-width="3.2" stroke-linejoin="round"/><path d="M27 21h6l5 6v6h-11" fill="none" stroke="#e2621b" stroke-width="3.2" stroke-linejoin="round"/><circle cx="16" cy="35" r="3" fill="#e2621b"/><circle cx="32" cy="35" r="3" fill="#e2621b"/></svg>`;

function notFoundPage() {
  return errorShell(404, ERROR_MARK);
}

function errorPage() {
  return errorShell(500, ERROR_MARK);
}


function sendHtml(res, html, status = 200) {
  const headers = { 'Content-Type': 'text/html; charset=utf-8' };
  if (LAST_LANG_COOKIE) headers['Set-Cookie'] = LAST_LANG_COOKIE;
  res.writeHead(status, headers);
  res.end(html);
}

function serveStatic(req, res, pathname) {
  const rel = pathname.replace(/^\/+/, '');
  const file = path.join(PUBLIC_DIR, rel);
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
  const ext = path.extname(file);
  const body = fs.readFileSync(file);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000, immutable' : 'public, max-age=120',
    'Content-Length': body.length,
  });
  res.end(body);
  return true;
}

function homeFor(user) {
  if (!user) return '/login';
  if (user.role === 'driver') return '/m/driver';
  if (user.role === 'customer') return '/m/customer';
  return '/app';
}

function setSession(user) {
  const token = signSession({ uid: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 });
  return `fl_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${604800}`;
}

function requireRole(res, user, roles, next) {
  if (!user) return redirect(res, '/login');
  if (!roles.includes(user.role)) return redirect(res, homeFor(user));
  return next();
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { pathname = url.pathname; }
  const msg = url.searchParams.get('msg') || '';
  const err = url.searchParams.get('err') || '';
  const lang = langFromReq(req, url);
  setShellLang(lang);
  LAST_LANG_COOKIE = `lang=${lang}; Path=/; SameSite=Lax; Max-Age=31536000`;

  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, shipments: one('SELECT count(*) AS n FROM shipments').n }));
    return;
  }

  if (pathname.startsWith('/lang/')) {
    const code = pathname.split('/').pop() === 'en' ? 'en' : 'ar';
    const back = req.headers.referer || '/';
    return redirect(res, back, { 'Set-Cookie': `lang=${code}; Path=/; SameSite=Lax; Max-Age=31536000` });
  }

  if (serveStatic(req, res, pathname)) return;

  const user = currentUser(req);

  try {
    if (pathname === '/' && req.method === 'GET') {
      const recent = q.recentActivity(4);
      const live = [
        { title: `شحنة ${recent[0] ? recent[0].code : '5821'}`, status: recent[0] ? recent[0].status : 'تم التسليم', city: recent[0] ? recent[0].to_city : 'المعادي', value: recent[0] ? moneyFmt(recent[0].fee) : '١٨٠ ج.م', photo: 's-parcels.jpg', alt: 'كراتين شحن في المخزن' },
        { title: 'موتوسيكل 31', status: 'في الطريق', city: recent[1] ? recent[1].to_city : 'الدقي', value: recent[1] ? moneyFmt(recent[1].fee) : '٩٥ ج.م', photo: 'v-moto.jpg', alt: 'موتوسيكل توصيل على الطريق' },
        { title: 'فان 07', status: 'تم التوزيع', city: recent[2] ? recent[2].to_city : 'مدينة نصر', value: recent[2] ? moneyFmt(recent[2].fee) : '٢٤٠ ج.م', photo: 'v-van.jpg', alt: 'فان توصيل أبيض متوقف على جانب الطريق' },
        { title: 'نقل 12', status: 'في الطريق', city: recent[3] ? recent[3].to_city : 'المعادي', value: recent[3] ? moneyFmt(recent[3].fee) : '٣٢٠ ج.م', photo: 'v-truck.jpg', alt: 'شاحنة نقل على الطريق السريع' },
      ];
      sendHtml(res, landingPage({
        kpis: q.kpis(), series: q.series(14), live, types: q.fleetMix(),
      }));
      return;
    }

    if (pathname === '/login' && req.method === 'GET') {
      if (user) return redirect(res, homeFor(user));
      sendHtml(res, loginPage({ kpis: q.kpis(), brandName: 'Fleet OS' }));
      return;
    }

    if (pathname === '/login' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.get('email') || '').trim().toLowerCase();
      const password = String(body.get('password') || '');
      const found = one('SELECT * FROM users WHERE lower(email) = ?', email);
      if (!found || !verifyPassword(password, found.password_hash)) {
        sendHtml(res, loginPage({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة', kpis: q.kpis(), brandName: 'Fleet OS', email }), 401);
        return;
      }
      redirect(res, homeFor(found), { 'Set-Cookie': setSession(found) });
      return;
    }

    if (pathname.startsWith('/login/demo/') && req.method === 'GET') {
      const role = pathname.split('/').pop();
      const email = role === 'admin' ? 'admin@fleetos.app' : role === 'driver' ? 'driver@fleetos.app' : role === 'customer' ? 'customer@fleetos.app' : '';
      const found = email ? one('SELECT * FROM users WHERE email = ?', email) : null;
      if (!found) return redirect(res, '/login');
      redirect(res, homeFor(found), { 'Set-Cookie': setSession(found) });
      return;
    }

    if (pathname === '/logout') {
      redirect(res, '/login', { 'Set-Cookie': 'fl_session=; Path=/; Max-Age=0' });
      return;
    }

    // ------------------------------------------------------------- phone apps
    if (pathname === '/m/driver') {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin' && user.role !== 'driver') return redirect(res, homeFor(user));
      const driverId = user.driver_id ? user.driver_id : 1;
      const flash = url.searchParams.get('msg') || '';
      sendHtml(res, driverAppPage({ ...q.driverHome(driverId), flash }));
      return;
    }

    if (pathname === '/m/driver/confirm' && req.method === 'POST') {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent('/m/driver')}`);
      if (user.role !== 'admin' && user.role !== 'driver') return redirect(res, homeFor(user));
      const driverId = user.driver_id ? user.driver_id : 1;
      const body = await readBody(req);
      const shipmentId = Number(body.get('shipment_id') || 0);
      const shipment = shipmentId ? one('SELECT * FROM shipments WHERE id = ? AND driver_id = ?', shipmentId, driverId) : null;
      if (!shipment || !['في الطريق', 'متأخرة', 'تم التوزيع'].includes(shipment.status)) {
        return redirect(res, '/m/driver?msg=' + encodeURIComponent('لا توجد شحنة قابلة للتسليم'));
      }
      const delivered = 'تم التسليم';
      if (!SHIPMENT_STATUS.includes(delivered)) return redirect(res, '/m/driver');
      run("UPDATE shipments SET status = ?, delivered_at = datetime('now') WHERE id = ? AND driver_id = ?", delivered, shipmentId, driverId);
      run("INSERT INTO tracking_events (shipment_id, at, label, note) VALUES (?, datetime('now'), ?, ?)", shipmentId, delivered, 'تم التسليم من تطبيق السائق');
      return redirect(res, '/m/driver?msg=' + encodeURIComponent(`تم تسليم الشحنة ${shipment.code}`));
    }

    if (pathname === '/m/customer') {
      if (!user) return redirect(res, `/login?next=${encodeURIComponent(pathname)}`);
      if (user.role !== 'admin' && user.role !== 'customer') return redirect(res, homeFor(user));
      const customerId = user.customer_id ? user.customer_id : 1;
      sendHtml(res, customerAppPage(q.customerHome(customerId)));
      return;
    }

    // ------------------------------------------------------------- dashboard
    if (pathname === '/app' || pathname.startsWith('/app/')) {
      return requireRole(res, user, ['admin', 'agent', 'driver', 'customer'], async () => {
        if (user.role !== 'admin') return redirect(res, homeFor(user));

        // ---------------------------------------------------------------- writes
        if (pathname === '/app/shipments' && req.method === 'POST') {
          const body = await readBody(req);
          const parcels = Math.max(1, Number(body.get('parcels') || 1));
          const postedStatus = String(body.get('status') || 'جديدة');
          if (!SHIPMENT_STATUS.includes(postedStatus)) {
            return redirect(res, '/app/shipments?err=' + encodeURIComponent('حالة غير مسموحة للشحنة'));
          }
          const customerId = Number(body.get('customer_id') || 0);
          const customerRow = customerId ? one('SELECT id FROM customers WHERE id = ?', customerId) : null;
          if (!customerRow) {
            return redirect(res, '/app/shipments?err=' + encodeURIComponent('العميل غير موجود، اختار عميل مسجل'));
          }
          const perParcel = Number(getSetting('per_parcel', '18'));
          const base = Number(getSetting('base_fee', '60'));
          const fee = Math.round((base + parcels * perParcel) / 5) * 5;
          const nextId = one('SELECT coalesce(max(id), 0) + 1 AS n FROM shipments').n;
          run(`INSERT INTO shipments (id, code, customer_id, vehicle_id, driver_id, from_city, to_city, address, parcels, weight_kg, cod_amount, fee, status, promised_at, delivered_at, created_at)
            VALUES (?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, datetime('now'))`,
            nextId, String(5820 + nextId), customerId, String(body.get('from_city') || 'القاهرة'),
            String(body.get('to_city') || 'الجيزة'), String(body.get('address') || ''), parcels, parcels * 4,
            Number(body.get('cod_amount') || 0), fee, postedStatus, String(body.get('promised_at') || ''));
          run('INSERT INTO stops (shipment_id, seq, address, city, status, eta) VALUES (?, 1, ?, ?, ?, ?)',
            nextId, String(body.get('address') || ''), String(body.get('to_city') || 'الجيزة'), 'منتظرة', String(body.get('promised_at') || ''));
          run('INSERT INTO tracking_events (shipment_id, at, label, note) VALUES (?, datetime(\'now\'), ?, ?)',
            nextId, 'تم إنشاء الشحنة', 'استلام من العميل');
          return redirect(res, '/app/shipments?msg=' + encodeURIComponent('تم إنشاء الشحنة'));
        }

        const shipDel = pathname.match(/^\/app\/shipments\/(\d+)\/delete$/);
        if (shipDel && req.method === 'GET') {
          const id = Number(shipDel[1]);
          const shipment = one('SELECT s.*, c.company FROM shipments s LEFT JOIN customers c ON c.id = s.customer_id WHERE s.id = ?', id);
          if (!shipment) return sendHtml(res, notFoundPage(), 404);
          const en = getLang() === 'en';
          return sendHtml(res, app.confirmPage({
            user,
            title: en ? `Delete shipment ${shipment.code}?` : `حذف الشحنة ${shipment.code}؟`,
            question: en
              ? `Shipment ${shipment.code} to ${shipment.to_city} will be removed. This cannot be undone.`
              : `الشحنة ${shipment.code} المتجهة إلى ${shipment.to_city} هتتشال. مفيش رجوع بعد كده.`,
            detail: [
              [en ? 'Customer' : 'العميل', shipment.company || '—'],
              [en ? 'Status' : 'الحالة', shipment.status],
              [en ? 'Parcels' : 'الطرود', String(shipment.parcels)],
            ],
            action: `/app/shipments/${id}/delete`,
            cancel: '/app/shipments',
            confirmLabel: en ? 'Delete shipment' : 'احذف الشحنة',
            cancelLabel: en ? 'Keep it' : 'رجوع',
          }));
        }
        if (shipDel && req.method === 'POST') {
          const id = Number(shipDel[1]);
          const shipment = one('SELECT * FROM shipments WHERE id = ?', id);
          if (!shipment) return redirect(res, '/app/shipments?err=' + encodeURIComponent('الشحنة غير موجودة'));
          const cashRows = one('SELECT count(*) AS n FROM cash WHERE shipment_id = ?', id).n;
          const podRows = one('SELECT count(*) AS n FROM pods WHERE shipment_id = ?', id).n;
          if (cashRows || podRows) {
            return redirect(res, '/app/shipments?err=' + encodeURIComponent(`الشحنة عليها ${podRows} إثبات تسليم و${cashRows} حركة نقدية، أرجعها بدل حذفها`));
          }
          run('DELETE FROM tracking_events WHERE shipment_id = ?', id);
          run('DELETE FROM stops WHERE shipment_id = ?', id);
          run('DELETE FROM shipments WHERE id = ?', id);
          return redirect(res, '/app/shipments?msg=' + encodeURIComponent('تم حذف الشحنة'));
        }

        if (pathname === '/app/fleet' && req.method === 'POST') {
          const body = await readBody(req);
          const postedStatus = String(body.get('status') || 'نشطة');
          const postedType = String(body.get('type') || 'فان');
          if (!VEHICLE_STATUS.includes(postedStatus) || !VEHICLE_TYPES.includes(postedType)) {
            return redirect(res, '/app/fleet?err=' + encodeURIComponent('قيمة غير مسموحة في النوع أو الحالة'));
          }
          const nextId = one('SELECT coalesce(max(id), 0) + 1 AS n FROM vehicles').n;
          run(`INSERT INTO vehicles (id, code, plate, type, model, year, capacity_kg, status, driver_id, odometer, last_service, photo)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, date('now'), '')`,
            nextId, 'VH-' + (100 + nextId), String(body.get('plate') || ''), postedType,
            String(body.get('model') || ''), Number(body.get('year') || 2024), Number(body.get('capacity_kg') || 1200),
            postedStatus, Number(body.get('odometer') || 0));
          return redirect(res, '/app/fleet?msg=' + encodeURIComponent('تمت إضافة المركبة'));
        }

        const vehDel = pathname.match(/^\/app\/fleet\/(\d+)\/delete$/);
        if (vehDel && req.method === 'GET') {
          const id = Number(vehDel[1]);
          const vehicle = one('SELECT * FROM vehicles WHERE id = ?', id);
          if (!vehicle) return sendHtml(res, notFoundPage(), 404);
          const en = getLang() === 'en';
          return sendHtml(res, app.confirmPage({
            user,
            title: en ? `Delete vehicle ${vehicle.code}?` : `حذف المركبة ${vehicle.code}؟`,
            question: en
              ? `Vehicle ${vehicle.code} (${vehicle.plate}) will be removed. This cannot be undone.`
              : `المركبة ${vehicle.code} (${vehicle.plate}) هتتشال. مفيش رجوع بعد كده.`,
            detail: [
              [en ? 'Type' : 'النوع', vehicle.type],
              [en ? 'Status' : 'الحالة', vehicle.status],
              [en ? 'Odometer' : 'العداد', String(vehicle.odometer)],
            ],
            action: `/app/fleet/${id}/delete`,
            cancel: '/app/fleet',
            confirmLabel: en ? 'Delete vehicle' : 'احذف المركبة',
            cancelLabel: en ? 'Keep it' : 'رجوع',
          }));
        }
        if (vehDel && req.method === 'POST') {
          const id = Number(vehDel[1]);
          run('UPDATE shipments SET vehicle_id = NULL WHERE vehicle_id = ?', id);
          run('DELETE FROM vehicles WHERE id = ?', id);
          return redirect(res, '/app/fleet?msg=' + encodeURIComponent('تم حذف المركبة'));
        }

        if (pathname === '/app/staff' && req.method === 'POST') {
          const body = await readBody(req);
          const email = String(body.get('email') || '').trim().toLowerCase();
          const password = String(body.get('password') || '');
          const role = ['admin', 'driver'].includes(String(body.get('role'))) ? String(body.get('role')) : 'admin';
          if (!email || password.length < 6) {
            return redirect(res, '/app/staff?err=' + encodeURIComponent('البريد وكلمة المرور مطلوبان (٦ أحرف على الأقل)'));
          }
          if (one('SELECT id FROM users WHERE lower(email) = ?', email)) {
            return redirect(res, '/app/staff?err=' + encodeURIComponent('البريد مستخدم بالفعل'));
          }
          const nextId = one('SELECT coalesce(max(id), 0) + 1 AS n FROM users').n;
          run('INSERT INTO users (id, name, email, password_hash, role, job_title, phone, driver_id, customer_id) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL)',
            nextId, String(body.get('name') || ''), email, hashPassword(password), role,
            role === 'admin' ? 'مدير الحركة' : 'سائق توصيل', String(body.get('phone') || ''));
          return redirect(res, '/app/staff?msg=' + encodeURIComponent('تمت إضافة الموظف'));
        }

        const staffDel = pathname.match(/^\/app\/staff\/(\d+)\/delete$/);
        if (staffDel && req.method === 'GET') {
          const id = Number(staffDel[1]);
          const target = one('SELECT * FROM users WHERE id = ?', id);
          if (!target) return sendHtml(res, notFoundPage(), 404);
          if (target.id === user.id) return redirect(res, '/app/staff?err=' + encodeURIComponent('لا يمكنك حذف حسابك'));
          const admins = one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n;
          if (target.role === 'admin' && admins <= 1) {
            return redirect(res, '/app/staff?err=' + encodeURIComponent('لا يمكن حذف آخر مدير في النظام'));
          }
          const en = getLang() === 'en';
          return sendHtml(res, app.confirmPage({
            user,
            title: en ? `Delete account ${target.name}?` : `حذف حساب ${target.name}؟`,
            question: en
              ? `${target.name} (${target.email}) will lose access immediately. This cannot be undone.`
              : `حساب ${target.name} (${target.email}) هيتقفل فورًا. مفيش رجوع بعد كده.`,
            detail: [
              [en ? 'Role' : 'الصلاحية', target.role],
              [en ? 'Email' : 'البريد', target.email],
            ],
            action: `/app/staff/${id}/delete`,
            cancel: '/app/staff',
            confirmLabel: en ? 'Delete account' : 'احذف الحساب',
            cancelLabel: en ? 'Keep it' : 'رجوع',
          }));
        }
        if (staffDel && req.method === 'POST') {
          const id = Number(staffDel[1]);
          if (id === user.id) return redirect(res, '/app/staff?err=' + encodeURIComponent('لا يمكنك حذف حسابك'));
          const target = one('SELECT * FROM users WHERE id = ?', id);
          if (!target) return redirect(res, '/app/staff?err=' + encodeURIComponent('الحساب غير موجود'));
          if (target.role === 'admin' && one("SELECT count(*) AS n FROM users WHERE role = 'admin'").n <= 1) {
            return redirect(res, '/app/staff?err=' + encodeURIComponent('لا يمكن حذف آخر مدير'));
          }
          run('DELETE FROM users WHERE id = ?', id);
          return redirect(res, '/app/staff?msg=' + encodeURIComponent('تم حذف الموظف'));
        }

        if (pathname === '/app/staff' && req.method === 'GET') {
          sendHtml(res, app.staffPage({
            user, rows: all("SELECT * FROM users WHERE role IN ('admin','driver') ORDER BY role, id"), flash: msg, error: err,
          }));
          return;
        }


        if (pathname === '/app') {
          sendHtml(res, app.dashboardPage({
            user, kpis: q.kpis(), series: q.series(14), recent: q.recentActivity(6),
            mix: q.statusMix(), queue: q.dispatchBoard(5), flash: msg, error: err,
          }));
          return;
        }

        if (pathname === '/app/shipments') {
          const filters = { status: url.searchParams.get('status') || '', city: url.searchParams.get('city') || '', q: url.searchParams.get('q') || '' };
          const pageSize = 24;
          let page = Math.max(1, Number(url.searchParams.get('page') || 1));
          let res1 = q.shipmentList({ ...filters, limit: pageSize, offset: (page - 1) * pageSize });
          const lastPage = Math.max(1, Math.ceil(res1.count / pageSize));
          if (page > lastPage) {
            page = lastPage;
            res1 = q.shipmentList({ ...filters, limit: pageSize, offset: (page - 1) * pageSize });
          }
          sendHtml(res, app.shipmentsPage({
            user, rows: res1.rows, count: res1.count, page, pageSize, filters,
            customers: all('SELECT id, company FROM customers ORDER BY company LIMIT 60'),
            statuses: q.statusMix().map((s) => s.status),
            cities: all('SELECT DISTINCT to_city AS c FROM shipments ORDER BY c').map((r) => r.c),
            flash: msg, error: err,
          }));
          return;
        }

        const shipMatch = pathname.match(/^\/app\/shipment\/(\d+)$/);
        if (shipMatch) {
          const detail = q.shipmentDetail(Number(shipMatch[1]));
          if (!detail) return sendHtml(res, notFoundPage(), 404);
          sendHtml(res, app.shipmentPage({ user, ...detail, flash: msg, error: err }));
          return;
        }

        if (pathname === '/app/dispatch') {
          sendHtml(res, app.dispatchPage({
            user, rows: q.dispatchBoard(14), pipeline: q.statusMix().filter((s) => ['جديدة', 'تم التوزيع', 'في الطريق', 'متأخرة'].includes(s.status)),
            flash: msg, error: err,
          }));
          return;
        }

        if (pathname === '/app/driver-app') {
          const d = q.driverHome(1);
          sendHtml(res, app.driverAppPage({ user, queue: d.queue, driver: d.driver, stats: { done: d.done, cash: d.cash }, flash: msg, error: err }));
          return;
        }

        if (pathname === '/app/tracking') {
          const inTransit = one("SELECT count(*) AS n FROM shipments WHERE status IN ('في الطريق','متأخرة')").n;
          sendHtml(res, app.trackingPage({ user, feed: q.trackingFeed(16), inTransit, flash: msg, error: err }));
          return;
        }

        if (pathname === '/app/pod') {
          sendHtml(res, app.podPage({ user, rows: q.podList(16), stats: q.podStats(), flash: msg, error: err }));
          return;
        }

        if (pathname === '/app/cash') {
          if (req.method === 'POST') {
            const body = await readBody(req);
            const id = Number(body.get('id') || 0);
            if (id) run("UPDATE cash SET status = 'محصل', collected_at = datetime('now') WHERE id = ?", id);
            return redirect(res, '/app/cash?msg=' + encodeURIComponent('تم تسجيل التحصيل'));
          }
          sendHtml(res, app.cashPage({ user, rows: q.cashList(16), summary: q.cashSummary(), flash: msg, error: err }));
          return;
        }

        if (pathname === '/app/fleet') {
          const filters = { status: url.searchParams.get('status') || '' };
          sendHtml(res, app.fleetPage({
            user, rows: q.fleetList({ ...filters, limit: 24 }), mix: q.fleetMix(),
            statuses: ['نشطة', 'صيانة', 'متوقفة'], filters, flash: msg, error: err,
          }));
          return;
        }

        if (pathname === '/app/customers') {
          sendHtml(res, app.customersPage({ user, rows: q.customersList(20), flash: msg, error: err }));
          return;
        }

        if (pathname === '/app/reports') {
          const r = q.reports();
          sendHtml(res, app.reportsPage({ user, ...r, flash: msg, error: err }));
          return;
        }

        if (pathname === '/app/admin') {
          if (req.method === 'POST') {
            const body = await readBody(req);
            const set = (k, v) => run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, String(v));
            set('base_fee', body.get('base_fee') || '60');
            set('per_parcel', body.get('per_parcel') || '18');
            set('support_phone', body.get('support_phone') || '');
            set('support_email', body.get('support_email') || '');
            return redirect(res, '/app/admin?msg=' + encodeURIComponent('تم حفظ الإعدادات'));
          }
          sendHtml(res, app.adminPage({
            user,
            rows: all('SELECT * FROM users ORDER BY id'),
            stats: q.platformStats(),
            settings: {
              base_fee: getSetting('base_fee', '60'), per_parcel: getSetting('per_parcel', '18'),
              support_phone: getSetting('support_phone', ''), support_email: getSetting('support_email', ''),
            },
            flash: msg, error: err,
          }));
          return;
        }

        sendHtml(res, notFoundPage(), 404);
      });
    }

    sendHtml(res, notFoundPage(), 404);
  } catch (error) {
    console.error(error);
    sendHtml(res, `<div style="font-family:sans-serif;padding:40px;direction:rtl">حصل خطأ في السيرفر: ${String(error.message)}</div>`, 500);
  }
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((e) => {
    console.error('[error]', req.method, req.url, e && e.message);
    if (res.headersSent) { try { res.end(); } catch {} return; }
    sendHtml(res, errorPage(), 500);
  });
});

server.listen(PORT, () => {
  console.log(`Fleet OS on http://localhost:${PORT}`);
});

function moneyFmt(v) {
  return `${new Intl.NumberFormat('en-US').format(Math.round(Number(v || 0)))} ج.م`;
}
