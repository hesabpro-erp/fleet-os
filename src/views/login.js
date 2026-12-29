import { doc, esc, icon, brand, getLang } from './layout.js';
import { num, pct } from '../format.js';

const DEMOS = {
  ar: [
    ['مدير الحركة', 'admin@fleetos.app', 'admin1234', 'كل الشاشات: توزيع، أسطول، تحصيل، تقارير'],
    ['سائق', 'driver@fleetos.app', 'driver1234', 'تطبيق السائق: رحلة اليوم وتأكيد التسليم'],
    ['عميل', 'customer@fleetos.app', 'client1234', 'تطبيق العميل: تتبع الشحنة والوصول'],
  ],
  en: [
    ['Dispatch manager', 'admin@fleetos.app', 'admin1234', 'All screens: dispatch, fleet, collection, reports'],
    ['Driver', 'driver@fleetos.app', 'driver1234', 'Driver app: the day trip and delivery confirmation'],
    ['Customer', 'customer@fleetos.app', 'client1234', 'Customer app: shipment tracking and arrival'],
  ],
};

const COPY = {
  ar: {
    hero: 'أسطولك وشحناتك<br />على شاشة واحدة',
    sub: 'وزّع الشحنات على السائقين، تابع كل مركبة، وسجّل إثبات التسليم والتحصيل من نفس المكان.',
    stats: ['مركبة نشطة', 'تسليم اليوم', 'في الموعد'],
    bullets: ['ثلاث صلاحيات: مدير حركة، سائق، عميل', 'بيانات شحن حقيقية على القاعدة', 'تطبيقين للموبايل: السائق والعميل'],
    title: 'تسجيل الدخول', note: 'ادخل بحسابك أو جرّب واحد من حسابات العرض.',
    email: 'البريد الإلكتروني', password: 'كلمة المرور', submit: 'دخول', demoHead: 'حسابات العرض',
    foot: 'الصلاحيات مفروضة على السيرفر: كل دور بيشوف شاشته وبس.',
  },
  en: {
    hero: 'Your whole fleet<br />on one screen',
    sub: 'Dispatch shipments to drivers, follow every vehicle, and capture proof of delivery and collection in one place.',
    stats: ['Active vehicles', 'Deliveries today', 'On time'],
    bullets: ['Three roles: dispatch manager, driver, customer', 'Real shipping data in the database', 'Two phone apps: driver and customer'],
    title: 'Sign in', note: 'Sign in with your account or use one of the demo accounts.',
    email: 'Email', password: 'Password', submit: 'Sign in', demoHead: 'Demo accounts',
    foot: 'Roles are enforced on the server: each role sees only its own screens.',
  },
};

export function loginPage({ kpis, error = '', email = '' }) {
  const lang = getLang();
  const c = COPY[lang];
  const demos = DEMOS[lang];
  const body = `<div class="auth-wrap">
  <aside class="auth-side">
    <a class="brand brand-light" href="/">${brand()}</a>
    <h2>${c.hero}</h2>
    <p>${c.sub}</p>
    <div class="stats">
      <div><b>${num(kpis.vehicles)}</b><span>${c.stats[0]}</span></div>
      <div><b>${num(kpis.today)}</b><span>${c.stats[1]}</span></div>
      <div><b>${pct(kpis.rate)}</b><span>${c.stats[2]}</span></div>
    </div>
    <ul class="auth-list">
      <li>${icon('check', 16)} ${c.bullets[0]}</li>
      <li>${icon('check', 16)} ${c.bullets[1]}</li>
      <li>${icon('check', 16)} ${c.bullets[2]}</li>
    </ul>
  </aside>
  <main class="auth-main">
    <div class="auth-card">
      <h1>${c.title}</h1>
      <p class="sub">${c.note}</p>
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      <form method="post" action="/login">
        <div class="field">
          <label for="email">${c.email}</label>
          <input id="email" name="email" type="email" dir="ltr" value="${esc(email)}" placeholder="admin@fleetos.app" required />
        </div>
        <div class="field">
          <label for="password">${c.password}</label>
          <input id="password" name="password" type="password" dir="ltr" placeholder="••••••••" required />
        </div>
        <button class="btn btn-primary btn-block" type="submit">${c.submit}</button>
      </form>
      <div class="demo-accounts">
        <h4>${c.demoHead}</h4>
        ${demos.map(([role, mail, pass, note], i) => `<a class="demo-btn" href="/login/demo/${['admin', 'driver', 'customer'][i]}">
          <b>${esc(role)}</b><span dir="ltr">${esc(mail)} · ${esc(pass)}</span><em>${esc(note)}</em>
        </a>`).join('')}
      </div>
      <p class="auth-note">${c.foot}</p>
    </div>
  </main>
</div>`;
  return doc({ title: 'تسجيل الدخول · Fleet OS', description: 'دخول Fleet OS', body });
}
