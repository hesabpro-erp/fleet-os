import { esc, icon, doc, logoMark, getLang } from './layout.js';
import { num, money, arTime, plateText } from '../format.js';

function frame({ role, title, rows, cta, tabs, note, ctaForm, ctaOff = false }) {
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
        ${ctaForm ? `<form method="post" action="${esc(ctaForm.action)}">
          <input type="hidden" name="shipment_id" value="${esc(String(ctaForm.shipmentId))}" />
          <button class="phone-cta" type="submit">${esc(cta)}</button>
        </form>` : `<div class="phone-cta${ctaOff ? ' is-off' : ''}">${esc(cta)}</div>`}
        <nav class="phone-tabs">
          ${tabs.map(([ico, label, on]) => `<span class="${on ? 'on' : ''}">${icon(ico, 18)}<em>${esc(label)}</em></span>`).join('')}
        </nav>
      </div>
    </div>
  </div>
</div>`;
}

export function driverAppPage({ driver, queue, done, cash, vehicle, flash = '' }) {
  const first = queue[0];
  const rows = [
    ['route', first ? `رحلة ${first.code}` : 'رحلة اليوم', first ? (queue.length === 1 ? 'محطة واحدة' : `${num(queue.length)} محطات`) : 'لا رحلات'],
    ['pin', 'محطات الرحلة', first && first.parcels === 1 ? 'كرتونة واحدة' : `${num(first ? first.parcels : 0)} كراتين`],
    ['doc', 'توقيع المستلم', 'جاهز'],
    ['car', 'المركبة', vehicle ? `${vehicle.type} · ${plateText(vehicle.plate, getLang())}` : '—'],
  ];
  const body = frame({
    role: 'السائق',
    rows,
    cta: first ? 'أكد التسليم' : 'لا رحلات اليوم',
    ctaOff: !first,
    tabs: [['gauge', 'الرحلة', true], ['box', 'الشحنات', false], ['pin', 'الخريطة', false], ['user', 'حسابي', false]],
    note: flash || `تسليمات اليوم: ${num(done)} · نقدية معلقة: ${money(cash)}`,
    ctaForm: first ? { action: '/m/driver/confirm', shipmentId: first.id } : null,
  });
  return doc({ title: 'تطبيق السائق · Fleet OS', description: 'تطبيق السائق', body: `<div class="mobile-page">${body}</div>` });
}

export function customerAppPage({ customer, live, history, spend }) {
  const s = live[0] || history[0];
  const rows = [
    ['box', s ? `شحنة ${s.code}` : 'لا شحنة حالية', s ? s.status : '—'],
    ['route', 'المسار', s ? (getLang() === 'en' ? `From ${s.from_city}, to ${s.to_city}` : `من ${s.from_city} إلى ${s.to_city}`) : '—'],
    ['clock', 'الوصول', s ? arTime(s.promised_at) : '—'],
    ['phone', 'تواصل مع السائق', s && s.driver ? s.driver : '—'],
  ];
  const body = frame({
    role: 'العميل',
    rows,
    cta: 'تبع الشحنة',
    tabs: [['box', 'شحناتي', true], ['pin', 'التتبع', false], ['doc', 'الفواتير', false], ['user', 'حسابي', false]],
    note: `${customer.company} · ${history.length === 1 ? 'شحنة حديثة واحدة' : `${num(history.length)} شحنات حديثة`} · رسوم ${money(spend)}`,
  });
  return doc({ title: 'تطبيق العميل · Fleet OS', description: 'تطبيق العميل', body: `<div class="mobile-page">${body}</div>` });
}
