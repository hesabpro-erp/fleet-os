import { getSetting } from '../db.js';
import { translateHtml, dirFor } from '../i18n.js';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let CURRENT_LANG = 'ar';
export function setLang(lang) { CURRENT_LANG = lang === 'en' ? 'en' : 'ar'; }
export function getLang() { return CURRENT_LANG; }

export function doc({ title, description = '', body, lang = CURRENT_LANG, head = '' }) {
  const html = `<!doctype html>
<html lang="${lang}" dir="${dirFor(lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="preload" href="/fonts/Tajawal-700.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
${head}
</head>
<body class="lang-${lang}">
${body}
</body>
</html>`;
  return translateHtml(html, lang);
}

const ICONS = {
  truck: '<path d="M3 16V6h11v10"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  box: '<path d="M12 3l8 4v10l-8 4-8-4V7z"/><path d="M4 7l8 4 8-4M12 11v10"/>',
  route: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H14a4 4 0 0 1 0 8h-4a4 4 0 0 0 0 8h5.5"/>',
  pin: '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9v6M18 9v6"/>',
  wrench: '<path d="M15 3a5 5 0 0 0-4.6 7L4 16.4V20h3.6l6.4-6.4A5 5 0 1 0 15 3z"/>',
  gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 14l4-4"/><circle cx="12" cy="18" r="1.4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M17.5 20a6.6 6.6 0 0 0-2-4.7"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7" y="12" width="3" height="5"/><rect x="12" y="8" width="3" height="9"/><rect x="17" y="5" width="3" height="12"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7"/><path d="M10.5 20a2 2 0 0 0 3 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10.5 5h3"/><path d="M11 18.5h2"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-1.5 4L16 12H5z"/>',
  arrow: '<path d="M14 6l-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>',
  van: '<path d="M3 16V9h10l4 4h4v3"/><path d="M3 12h10"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  trailer: '<rect x="2.5" y="7" width="15" height="8" rx="1"/><path d="M17.5 15h4V9h-4"/><circle cx="7" cy="18" r="2"/><circle cx="19" cy="18" r="2"/>',
  moto: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h5l2-6h-3"/><path d="M13 11l-1-3h3"/><path d="M6 17l3-6h4"/>',
  reefer: '<rect x="2.5" y="6" width="14" height="9" rx="1"/><path d="M16.5 15h4V9h-4"/><circle cx="7" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M9.5 8.5v4M7.5 9.5l4 2M11.5 9.5l-4 2"/>',
};

export function icon(name, size = 20) {
  return `<svg class="ico-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

export function globeIcon() {
  return `<svg class="globe" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 2.5 15.4 0 18M12 3c-2.5 2.6-2.5 15.4 0 18"/></svg>`;
}

export function logoMark(size = 30) {
  return `<svg class="logo-mark" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#171717"/><path d="M10 33V17h17v16" fill="none" stroke="#e2621b" stroke-width="3.2" stroke-linejoin="round"/><path d="M27 21h6l5 6v6h-11" fill="none" stroke="#e2621b" stroke-width="3.2" stroke-linejoin="round"/><circle cx="16" cy="35" r="3" fill="#e2621b"/><circle cx="32" cy="35" r="3" fill="#e2621b"/></svg>`;
}

export function brand() {
  return `${logoMark(28)}<span class="brand-text"><span class="brand-word">Fleet<span class="brand-dot"> OS</span></span><span class="brand-sub">${getLang() === 'en' ? 'Fleet and delivery management' : 'إدارة الأسطول والتوصيل'}</span></span>`;
}

export function langSwitch(lang = CURRENT_LANG) {
  const other = lang === 'en' ? 'ar' : 'en';
  const label = lang === 'en' ? 'عربي' : 'EN';
  return `<a class="lang-pill" href="/lang/${other}" aria-label="Switch language">${globeIcon()}<span>${label}</span></a>`;
}

export function publicNav({ active = '', lang = CURRENT_LANG } = {}) {
  const en = getLang() === 'en';
  const links = en ? [
    ['/', 'Home'],
    ['/#fleet', 'Vehicles'],
    ['/#drivers', 'Drivers'],
    ['/#shipments', 'Shipments'],
  ] : [
    ['/', 'الرئيسية'],
    ['/#fleet', 'المركبات'],
    ['/#drivers', 'السائقين'],
    ['/#shipments', 'الشحنات'],
  ];
  return `<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="/" aria-label="Fleet OS">${brand()}</a>
    <nav class="nav-links">
      ${links.map(([href, label]) => `<a href="${href}"${active === label ? ' class="on"' : ''}>${label}</a>`).join('\n      ')}
    </nav>
    <div class="nav-actions">
      ${langSwitch(lang)}
      <a class="btn btn-primary btn-sm" href="/login">${en ? 'Sign in' : 'دخول'}</a>
    </div>
  </div>
</header>`;
}

export function publicFooter({ lang = CURRENT_LANG } = {}) {
  const en = getLang() === 'en';
  const F = en ? {
    lead: 'Fleet and delivery management in one place: dispatch shipments, follow every driver on the map, and record proof of delivery and cash collection.',
    badges: ['Every vehicle tracked live', 'Signed proof of delivery'],
    col1: 'Platform',
    l1: ['Vehicles', '/#fleet'], l2: ['Shipments', '/#shipments'], l3: ['Sign in', '/login'],
    col2: 'Support',
    help: 'Help centre',
    col3: 'For merchants',
    m1: 'Open a shipping account', m2: 'Terms of use', m3: 'Privacy policy',
    note: '© 2026 Fleet OS. All rights reserved.',
  } : {
    lead: 'نظام إدارة أسطول وتوصيل: وزّع الشحنات، تابع السائقين على الخريطة، وسجّل إثبات التسليم والتحصيل من مكان واحد.',
    badges: ['متابعة لحظية لكل مركبة', 'إثبات تسليم موقّع'],
    col1: 'المنصة',
    l1: ['المركبات', '/#fleet'], l2: ['الشحنات', '/#shipments'], l3: ['تسجيل الدخول', '/login'],
    col2: 'الدعم',
    help: 'مركز المساعدة',
    col3: 'للتجار',
    m1: 'افتح حساب شحن', m2: 'شروط الاستخدام', m3: 'سياسة الخصوصية',
    note: '© 2026 Fleet OS. جميع الحقوق محفوظة.',
  };
  const hours = en ? 'Daily, 8 AM to 10 PM' : esc(getSetting('support_hours', 'يوميًا من ٨ ص إلى ١٠ م'));
  return `<footer class="footer">
  <div class="footer-inner">
    <div class="footer-brand">
      <a class="brand" href="/">${brand()}</a>
      <p>${F.lead}</p>
      <div class="footer-badges">
        <span>${icon('check', 15)} ${F.badges[0]}</span>
        <span>${icon('check', 15)} ${F.badges[1]}</span>
      </div>
    </div>
    <div>
      <h4>${F.col1}</h4>
      <ul>
        <li><a href="${F.l1[1]}">${F.l1[0]}</a></li>
        <li><a href="${F.l2[1]}">${F.l2[0]}</a></li>
        <li><a href="${F.l3[1]}">${F.l3[0]}</a></li>
      </ul>
    </div>
    <div>
      <h4>${F.col2}</h4>
      <ul>
        <li dir="ltr" style="text-align:${en ? 'left' : 'right'}">${esc(getSetting('support_phone', '0100 445 2211'))}</li>
        <li dir="ltr" style="text-align:${en ? 'left' : 'right'}">${esc(getSetting('support_email', 'support@fleetos.app'))}</li>
        <li>${hours}</li>
        <li>${F.help}</li>
      </ul>
    </div>
    <div>
      <h4>${F.col3}</h4>
      <ul>
        <li>${F.m1}</li>
        <li>${F.m2}</li>
        <li>${F.m3}</li>
      </ul>
    </div>
  </div>
  <div class="note">${F.note}</div>
</footer>`;
}

const NAV = [
  ['/app', 'لوحة التحكم', 'gauge'],
  ['/app/shipments', 'الشحنات', 'box'],
  ['/app/dispatch', 'التوزيع', 'route'],
  ['/app/driver-app', 'تطبيق السائق', 'phone'],
  ['/app/tracking', 'التتبع', 'pin'],
  ['/app/pod', 'إثبات التسليم', 'doc'],
  ['/app/cash', 'تحصيل النقدية', 'cash'],
  ['/app/fleet', 'الأسطول', 'truck'],
  ['/app/customers', 'العملاء', 'users'],
  ['/app/reports', 'التقارير', 'chart'],
  ['/app/staff', 'الموظفون', 'users'],
  ['/app/admin', 'الإدارة', 'shield'],
];

export function appShell({ user, title, active, content, flash = '', error = '', subtitle = '', lang = CURRENT_LANG }) {
  const shell = `<div class="shell">
  <aside class="sidebar">
    <a class="side-brand" href="/app">${brand()}</a>
    <nav class="side-nav">
      ${NAV.map(([href, label, ico]) => `<a href="${href}" class="${href === active ? 'active' : ''}">${label}</a>`).join('\n      ')}
    </nav>
    <div class="side-foot">
      <div class="who">${esc(user.name)}</div>
      <div>${esc(user.job_title)}</div>
      <form method="post" action="/logout" style="margin-top:10px">
        <button class="btn btn-sm btn-outline btn-block" type="submit">تسجيل الخروج</button>
      </form>
    </div>
  </aside>
  <div class="main">
    <header class="topbar">
      <button class="icon-btn topbar-toggle" type="button" onclick="document.body.classList.toggle('drawer-open')" aria-label="القائمة">${icon('grid', 18)}</button>
      <div class="topbar-title">
        <h1>${esc(title)}</h1>
        ${subtitle ? `<span class="topbar-sub">${esc(subtitle)}</span>` : ''}
      </div>
      ${langSwitch(lang)}
      <button class="icon-btn" type="button" title="التنبيهات">${icon('bell', 18)}<span class="dot">3</span></button>
      <span class="user-chip"><span class="avatar">${icon('user', 15)}</span>${esc(user.job_title)}</span>
    </header>
    <div class="content">
      ${flash ? `<div class="alert alert-ok">${esc(flash)}</div>` : ''}
      ${error ? `<div class="alert alert-error">${esc(error)}</div>` : ''}
      ${content}
    </div>
  </div>
</div>
<div class="modal-back" id="cmodal" hidden>
  <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="cmodal-title">
    <div class="modal-head"><span class="cat-emoji">${icon('bell', 18)}</span><h3 id="cmodal-title">${getLang() === 'en' ? 'Please confirm' : 'تأكيد العملية'}</h3></div>
    <p id="cmodal-text"></p>
    <div class="modal-actions">
      <button class="btn btn-outline" type="button" id="cmodal-cancel">${getLang() === 'en' ? 'Cancel' : 'إلغاء'}</button>
      <button class="btn btn-danger" type="button" id="cmodal-ok">${getLang() === 'en' ? 'Delete' : 'حذف'}</button>
    </div>
  </div>
</div>
<script>
(function () {
  var back = document.getElementById('cmodal');
  if (!back) return;
  var text = document.getElementById('cmodal-text');
  var ok = document.getElementById('cmodal-ok');
  var cancel = document.getElementById('cmodal-cancel');
  var pending = null;
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.dataset || !form.dataset.confirm) return;
    if (form.dataset.confirmed === '1') return;
    e.preventDefault();
    pending = form;
    text.textContent = form.dataset.confirm;
    back.hidden = false;
    ok.focus();
  });
  function close() { back.hidden = true; pending = null; }
  ok.addEventListener('click', function () {
    if (!pending) return close();
    var form = pending;
    form.dataset.confirmed = '1';
    close();
    form.submit();
  });
  cancel.addEventListener('click', close);
  back.addEventListener('click', function (e) { if (e.target === back) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !back.hidden) close(); });
})();
</script>`;
  return doc({ title: `${title} · Fleet OS`, description: title, body: shell, lang });
}

const VEHICLE_ICON = { 'موتوسيكل': 'route', 'فان': 'truck', 'نقل': 'truck', 'تريلا': 'truck', 'مبرد': 'box' };
export function vehicleIcon(type, size = 16) {
  return icon(VEHICLE_ICON[type] || 'truck', size);
}
