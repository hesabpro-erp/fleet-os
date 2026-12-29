import { esc, icon, doc, logoMark } from './layout.js';
import { num, money, arTime } from '../format.js';

function frame({ role, title, rows, cta, tabs, note }) {
  return `<div class="mobile-stage">
  <div class="mobile-wrap">
    <div class="mobile-note">${esc(note)}</div>
    <div class="phone-device">
      <div class="phone-screen">
        <div class="phone-head">
          <span class="phone-brand">${logoMark(22)} <span class="phone-word">Fleet <em>OS</em></span></span>
          <span class="phone-role">${esc(role)}</span>
        </div>
        <div class="phone-rows">
          ${rows.map(([ico, label, value]) => `<div class="phone-row">
            <span class="phone-item-ico">${icon(ico, 16)}</span>
            <span class="phone-item-main">${esc(label)}</span>
            <b>${esc(value)}</b>
          </div>`).join('')}
        </div>
        <div class="phone-cta">${esc(cta)}</div>
        <nav class="phone-tabs">
          ${tabs.map(([ico, label, on]) => `<span class="${on ? 'on' : ''}">${icon(ico, 18)}<em>${esc(label)}</em></span>`).join('')}
        </nav>
      </div>
    </div>
  </div>
</div>`;
}

export function driverAppPage({ driver, queue, done, cash, vehicle }) {
  const first = queue[0];
  const rows = [
    ['route', first ? `رحلة ${first.code}` : 'رحلة اليوم', first ? `${num(queue.length)} محطة` : 'لا رحلات'],
    ['pin', 'محطات الرحلة', `${num(first ? first.parcels : 0)} كرتونة`],
    ['doc', 'توقيع المستلم', 'جاهز'],
    ['flag', 'بلاغ عطل', vehicle ? vehicle.plate : '—'],
  ];
  const body = frame({
    role: 'السائق',
    rows,
    cta: 'أكد التسليم',
    tabs: [['gauge', 'الرحلة', true], ['box', 'الشحنات', false], ['pin', 'الخريطة', false], ['user', 'حسابي', false]],
    note: `تسليمات اليوم: ${num(done)} · نقدية معلقة: ${money(cash)}`,
  });
  return doc({ title: 'تطبيق السائق · Fleet OS', description: 'تطبيق السائق', body: `<div class="mobile-page">${body}</div>` });
}

export function customerAppPage({ customer, live, history, spend }) {
  const s = live[0] || history[0];
  const rows = [
    ['box', s ? `شحنة ${s.code}` : 'لا شحنة حالية', s ? s.status : '—'],
    ['route', 'المسار', s ? `${s.from_city} ← ${s.to_city}` : '—'],
    ['clock', 'الوصول', s ? arTime(s.promised_at) : '—'],
    ['phone', 'تواصل مع السائق', s && s.driver ? s.driver : '—'],
  ];
  const body = frame({
    role: 'العميل',
    rows,
    cta: 'تبع الشحنة',
    tabs: [['box', 'شحناتي', true], ['pin', 'التتبع', false], ['doc', 'الفواتير', false], ['user', 'حسابي', false]],
    note: `${customer.company} · ${num(history.length)} شحنة حديثة · ${money(spend)} رسوم`,
  });
  return doc({ title: 'تطبيق العميل · Fleet OS', description: 'تطبيق العميل', body: `<div class="mobile-page">${body}</div>` });
}
