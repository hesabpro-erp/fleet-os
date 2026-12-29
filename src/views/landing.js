import { doc, esc, icon, getLang, brand, publicNav, publicFooter, globeIcon } from './layout.js';
import { num, money, pct, arDayMonth } from '../format.js';

const C = {
  ar: {
    eyebrow: 'نظام إدارة أسطول وتوصيل',
    h1: 'تابع كل عربية وكل شحنة لحظة بلحظة',
    lead: 'نظام سهل وسريع على الكمبيوتر والموبايل، بالعربي والإنجليزي: وزّع الشحنات على السواقين، شوف كل مركبة على الخريطة، وسجّل توقيع المستلم والتحصيل في نفس الشاشة.',
    cta1: 'جرب دلوقتي',
    cta2: 'شاهد العرض',
    proof: ['قيمة التحصيل بتتأكد قبل ما السائق يتحرك', 'إثبات تسليم موقّع', 'تحصيل نقدية للمندوب'],
    kpi: ['مركبة نشطة', 'تسليم اليوم', 'في الموعد'],
    liveHead: 'لوحة الحركة الآن',
    liveLead: 'آخر الشحنات اللي اتحركت في الشبكة، بنفس الأرقام اللي في لوحة التحكم.',
    liveMore: 'دخول لوحة التحكم',
    fleetHead: 'أسطول بكل الأحجام',
    fleetLead: 'من الموتوسيكل للشحنة الكبيرة، كل نوع له مسار ومركبة مخصصة.',
    vehicles: 'مركبة',
    active: 'نشطة',
    features: [
      ['توزيع ذكي للشحنات', 'كل شحنة بتتوزع على أقرب سائق ومركبة مناسبة للوزن، ومحطات الرحلة بتترتب تلقائيًا.'],
      ['تتبع لحظي', 'كل حدث على الشحنة بيتسجل بالوقت: خرجت من المخزن، في الطريق، تم التسليم أو مرتجع.'],
      ['إثبات تسليم', 'توقيع المستلم ووقت التسليم بيتحفظوا مع الشحنة، وتقدر تراجعهم في أي وقت.'],
      ['تحصيل النقدية', 'المبالغ اللي السائق حصّلها من العملاء بتظهر معلقة لحد ما تتورّد للخزنة.'],
    ],
    altDriver: 'سائق توصيل على سكوتر أثناء تسليم طلب',
    altWarehouse: 'رفوف مخزن عليها كراتين شحن',
    flowHead: 'من المخزن لباب العميل',
    flowLead: 'الشحنة بتبدأ باستلام من التاجر في المخزن، بتتوزع على رحلة، وبتتحرك مع السائق لحد التسليم. كل خطوة ليها وقت ومسؤول، والعميل يقدر يتابعها من تطبيق العميل.',
    ticks: ['استلام وتجميع في المخزن', 'رحلة بحد أقصى للوزن حسب نوع المركبة', 'توقيع المستلم وإثبات التسليم', 'تحصيل النقدية ومراجعتها'],
    ctaHead: 'جاهز تنقل شحناتك على Fleet OS؟',
    ctaLead: 'ادخل على حسابك، ضيف شحنتك الأولى، وشوف السائق على الخريطة قبل ما يسألك العميل.',
    ctaBtn: 'دخول',
    phoneSub: 'رحلات السائق',
    phoneRows: [['truck', 'نقل 12', '٤ رحلات'], ['truck', 'فان 07', '٦ رحلات'], ['route', 'موتوسيكل 31', '٩ رحلات'], ['box', 'شحنة 5821', 'تم التسليم']],
    phoneCta: 'ابدأ الرحلة',
    metaTitle: 'Fleet OS — إدارة الأسطول والتوصيل',
    metaDesc: 'نظام إدارة أسطول وتوصيل بالعربي: توزيع الشحنات، تتبع السائقين، إثبات التسليم وتحصيل النقدية.',
  },
  en: {
    eyebrow: 'Fleet and delivery management system',
    h1: 'Follow every vehicle and shipment in real time',
    lead: 'Fast and simple on desktop and mobile, in Arabic and English: dispatch shipments to drivers, see every vehicle on the map, and capture the receiver signature and cash collection on one screen.',
    cta1: 'Try it now',
    cta2: 'See how it works',
    proof: ['The collection amount is confirmed before the driver leaves', 'Signed proof of delivery', 'Cash collection for the driver'],
    kpi: ['Active vehicles', 'Deliveries today', 'On time'],
    liveHead: 'Live operations board',
    liveLead: 'The latest shipments moving through the network, with the same numbers you see in the dashboard.',
    liveMore: 'Open the dashboard',
    fleetHead: 'A fleet for every size',
    fleetLead: 'From a motorbike to a full truckload, every type has its own route and vehicle.',
    vehicles: 'Vehicles',
    active: 'Active',
    features: [
      ['Smart dispatch', 'Each shipment goes to the nearest driver in a vehicle that suits its weight, and the trip stops are ordered automatically.'],
      ['Live tracking', 'Every shipment event is timestamped: it left the warehouse, it is on the way, it was delivered or returned.'],
      ['Proof of delivery', 'The receiver signature and delivery time are stored with the shipment, and you can review them at any time.'],
      ['Cash collection', 'The cash a driver collects from customers stays pending until it is handed in to the treasury.'],
    ],
    altDriver: 'Delivery driver on a scooter handing over an order',
    altWarehouse: 'Warehouse shelves stacked with shipping cartons',
    flowHead: 'From the warehouse to the customer door',
    flowLead: 'A shipment starts when the merchant hands it over at the warehouse, is assigned to a trip, and moves with the driver until delivery. Every step has its own time and owner, and the customer can follow it from the customer app.',
    ticks: ['Receiving and consolidation at the warehouse', 'Trip weight limit set by the vehicle type', 'Receiver signature and proof of delivery', 'Cash collection and reconciliation'],
    ctaHead: 'Ready to move your shipments on Fleet OS?',
    ctaLead: 'Sign in, add your first shipment, and see the driver on the map before the customer asks.',
    ctaBtn: 'Sign in',
    phoneSub: 'Driver trips',
    phoneRows: [['truck', 'Truck 12', '4 trips'], ['truck', 'Van 07', '6 trips'], ['route', 'Motorbike 31', '9 trips'], ['box', 'Shipment 5821', 'Delivered']],
    phoneCta: 'Start trip',
    metaTitle: 'Fleet OS — Fleet and delivery management',
    metaDesc: 'Fleet and delivery management in Arabic and English: dispatch, live driver tracking, proof of delivery and cash collection.',
  },
};

function copy() { return C[getLang() === 'en' ? 'en' : 'ar']; }

const TYPE_ICON = { 'نقل': 'truck', 'فان': 'van', 'تريلا': 'trailer', 'موتوسيكل': 'moto', 'مبرد': 'reefer' };

function heroCard({ kpis, series }) {
  const t = copy();
  const max = Math.max(...series.map((s) => Math.max(s.deliveries, s.created)), 1);
  return `<div class="hero-card">
    <div class="mini-kpis">
      <div><b>${num(kpis.vehicles)}</b><span>${t.kpi[0]}</span></div>
      <div><b>${num(kpis.today)}</b><span>${t.kpi[1]}</span></div>
      <div><b>${pct(kpis.rate)}</b><span>${t.kpi[2]}</span></div>
    </div>
    <div class="mini-bars">
      ${series.map((s) => `<div class="mini-col"><i style="height:${Math.max(8, Math.round((s.deliveries / max) * 100))}%"></i><em style="height:${Math.max(6, Math.round((s.created / max) * 100))}%"></em></div>`).join('')}
    </div>
  </div>`;
}

function phoneMock() {
  const t = copy();
  return `<div class="hero-phone">
    <div class="phone-device">
      <div class="phone-screen">
        <div class="phone-head"><span>Fleet OS</span><small>${t.phoneSub}</small></div>
        <div class="phone-rows">
          ${t.phoneRows.map(([ic, label, count]) => `<div class="phone-row"><span>${icon(ic, 16)} ${label}</span><b>${count}</b></div>`).join('\n          ')}
        </div>
        <div class="phone-cta">${t.phoneCta}</div>
      </div>
    </div>
  </div>`;
}

export function landingPage({ kpis, series, live, types }) {
  const t = copy();
  const body = `${publicNav()}
<main class="pub">
  <section class="hero">
    <div class="hero-inner">
      <div class="hero-copy">
        <span class="hero-eyebrow">${icon('spark', 15)} ${t.eyebrow}</span>
        <h1>${t.h1}</h1>
        <p>${t.lead}</p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="/login">${t.cta1}</a>
          <a class="btn btn-outline btn-lg" href="#shipments">${t.cta2}</a>
        </div>
        <div class="hero-proof">
          ${t.proof.map((x) => `<span>${icon('check', 15)} ${x}</span>`).join('\n          ')}
        </div>
      </div>
      ${heroCard({ kpis, series })}
    </div>
  </section>

  <section class="section" id="shipments">
    <div class="section-head">
      <div>
        <h2>${t.liveHead}</h2>
        <p>${t.liveLead}</p>
      </div>
      <a class="link-more" href="/login">${t.liveMore} ${icon('arrow', 15)}</a>
    </div>
    <div class="prop-grid">
      ${live.map((s) => `<article class="prop-card">
        <div class="prop-photo"><img src="/img/${esc(s.photo)}" alt="${esc(s.alt)}" loading="lazy" /></div>
        <div class="prop-body">
          <div class="prop-top"><b>${esc(s.title)}</b><span class="chip">${esc(s.status)}</span></div>
          <div class="prop-meta">${icon('pin', 14)} ${esc(s.city)}</div>
          <div class="prop-price">${esc(s.value)}</div>
        </div>
      </article>`).join('')}
    </div>
  </section>

  <section class="section" id="fleet">
    <div class="section-head">
      <div>
        <h2>${t.fleetHead}</h2>
        <p>${t.fleetLead}</p>
      </div>
    </div>
    <div class="cat-grid">
      ${types.map((x) => `<div class="cat-card">
        <div class="cat-emoji">${icon(TYPE_ICON[x.type] || 'truck', 20)}</div>
        <b>${esc(x.type)}</b>
        <span>${num(x.n)} ${t.vehicles} · ${num(x.active)} ${t.active}</span>
      </div>`).join('')}
    </div>
  </section>

  <section class="section trio" id="drivers">
    <div class="feature-grid">
      ${t.features.map(([h, p2], i) => `<div class="feature">
        <div class="cat-emoji">${icon(['route', 'pin', 'doc', 'cash'][i] || 'route', 20)}</div>
        <h3>${h}</h3>
        <p>${p2}</p>
      </div>`).join('\n      ')}
    </div>
    <div class="photo-tile"><img src="/img/d-scooter.jpg" alt="${t.altDriver}" loading="lazy" /></div>
  </section>

  <section class="section split-2-1">
    <div class="photo-tile"><img src="/img/w-shelves.jpg" alt="${t.altWarehouse}" loading="lazy" /></div>
    <div class="card">
      <div class="card-head"><h3>${t.flowHead}</h3></div>
      <p class="muted">${t.flowLead}</p>
      <ul class="tick-list">
        ${t.ticks.map((x) => `<li>${icon('check', 15)} ${x}</li>`).join('\n        ')}
      </ul>
    </div>
  </section>

  <section class="section">
    <div class="cta-band">
      <div>
        <h2>${t.ctaHead}</h2>
        <p>${t.ctaLead}</p>
      </div>
      <a class="btn btn-primary btn-lg" href="/login">${t.ctaBtn}</a>
    </div>
  </section>
</main>
${publicFooter()}`;
  return doc({ title: t.metaTitle, description: t.metaDesc, body });
}
