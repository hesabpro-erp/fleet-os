import { esc, icon, appShell, vehicleIcon, getLang } from './layout.js';
import { plateText } from '../format.js';
import { num, money, pct, arDayMonth, arTime, minutesAgo, arDateTime, arCount } from '../format.js';

function kpiGrid(items) {
  return `<div class="kpi-grid">${items.map(([label, value, note]) => `<div class="kpi">
    <span class="kpi-label">${esc(label)}</span>
    <b class="kpi-value">${value}</b>
    ${note ? `<span class="kpi-note">${esc(note)}</span>` : ''}
  </div>`).join('')}</div>`;
}

function bars(series) {
  const max = Math.max(...series.map((s) => Math.max(s.deliveries, s.created)), 1);
  const marks = [0, Math.floor((series.length - 1) / 2), series.length - 1];
  return `<div class="ch">
    <div class="ch-line">
      ${series.map((s) => `<div class="ch-col">
        <div class="ch-pair">
          <i class="ch-a" style="height:${Math.max(4, Math.round((s.deliveries / max) * 100))}%" title="${esc(arDayMonth(s.day))} · تسليمات ${num(s.deliveries)}"></i>
          <i class="ch-b" style="height:${Math.max(3, Math.round((s.created / max) * 100))}%" title="${esc(arDayMonth(s.day))} · شحنات جديدة ${num(s.created)}"></i>
        </div>
      </div>`).join('')}
    </div>
    <div class="ch-axis mini-axis">${marks.map((i) => `<span>${esc(arDayMonth(series[i].day))}</span>`).join('')}</div>
    <div class="ch-legend"><span><i class="ch-swatch ch-a"></i> تسليمات</span><span><i class="ch-swatch ch-b"></i> شحنات جديدة</span></div>
  </div>`;
}

const STATUS_CLASS = {
  'تم التسليم': 'ok', 'في الطريق': 'info', 'جديدة': 'soft', 'تم التوزيع': 'soft', 'متأخرة': 'bad', 'مرتجع': 'warn',
  'نشطة': 'ok', 'صيانة': 'warn', 'متوقفة': 'bad', 'محصل': 'ok', 'معلق': 'warn', 'مؤكد': 'ok', 'بانتظار التأكيد': 'warn', 'تمت': 'ok',
};
function routeText(from, to) {
  const f = esc(from); const t = esc(to);
  return getLang() === 'en' ? `From ${f}, to ${t}` : `من ${f} إلى ${t}`;
}

function badge(text) {
  return `<span class="badge badge-${STATUS_CLASS[text] || 'soft'}">${esc(text)}</span>`;
}

function table(headers, rows) {
  return `<div class="table-wrap"><table class="table">
    <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody>
  </table></div>`;
}

// ------------------------------------------------------------------ dashboard
const CONFIRM = {
  ar: { shipment: 'حذف هذه الشحنة؟ لا يمكن التراجع.', vehicle: 'حذف هذه المركبة؟ لا يمكن التراجع.', staff: 'حذف هذا الموظف؟ لا يمكن التراجع.' },
  en: { shipment: 'Delete this shipment? This cannot be undone.', vehicle: 'Delete this vehicle? This cannot be undone.', staff: 'Delete this staff account? This cannot be undone.' },
};
function confirmText(kind) { return CONFIRM[getLang() === 'en' ? 'en' : 'ar'][kind]; }

export function confirmPage({ user, title, question, detail = [], action, cancel = '/app', confirmLabel = 'حذف', cancelLabel = 'رجوع' }) {
  const content = `<div class="card" style="max-width:620px;margin:0 auto">
    <div class="card-head"><h3>${esc(title)}</h3></div>
    <p style="margin:0 0 14px">${esc(question)}</p>
    ${detail.length ? `<div class="stat-line"><span>${detail.map(([k, v]) => `${esc(k)}: ${esc(v)}`).join(' · ')}</span></div>` : ''}
    <div style="display:flex;gap:10px;margin-top:18px">
      <form method="post" action="${esc(action)}"><button class="btn btn-primary" type="submit">${esc(confirmLabel)}</button></form>
      <a class="btn btn-outline" href="${esc(cancel)}">${esc(cancelLabel)}</a>
    </div>
  </div>`;
  return appShell({ user, title, active: '/app', content });
}

export function dashboardPage({ user, kpis, series, recent, mix, queue, flash, error }) {
  const content = `
  ${kpiGrid([
    ['مركبة نشطة', num(kpis.vehicles), 'من أسطول 78 مركبة'],
    ['تسليم اليوم', num(kpis.today), 'محدّث من سجل التسليم'],
    ['في الموعد', pct(kpis.rate), 'من سجل التوصيل'],
  ])}
  <div class="card">
    <div class="card-head"><h3>الأداء خلال ١٤ يوم</h3><span class="muted">تسليمات وشحنات جديدة كل يوم</span></div>
    ${bars(series)}
  </div>
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>آخر النشاط</h3><a class="link-more" href="/app/shipments">كل الشحنات ${icon('arrow', 14)}</a></div>
      ${table(['الشحنة', 'المدينة', 'الحالة', 'العميل'], recent.map((r) => `<tr>
        <td><a href="/app/shipment/${r.id}"><b>${esc(r.code)}</b></a><div class="cell-muted">${esc(r.vehicle_type || 'بدون مركبة')} <span class="plate">${esc(plateText(r.plate, getLang()))}</span></div></td>
        <td>${esc(r.to_city)}</td>
        <td>${badge(r.status)}</td>
        <td>${r.company ? esc(r.company) : `<span class="badge badge-bad">${getLang() === 'en' ? 'Missing customer' : 'عميل غير موجود'}</span>`}</td>
      </tr>`))}
    </div>
    <div class="card">
      <div class="card-head"><h3>توزيع الحالات</h3></div>
      ${mix.map((m) => `<div class="stat-line"><span>${esc(m.status)}</span><b>${num(m.n)}</b></div>`).join('')}
      <div class="card-head" style="margin-top:18px"><h3>شحنات مستنية توزيع</h3></div>
      ${queue.slice(0, 5).map((q) => `<div class="stat-line"><span>${esc(q.code)} · ${esc(q.to_city)}</span><b>${esc(q.company)}</b></div>`).join('')}
    </div>
  </div>`;
  return appShell({ user, title: 'لوحة التحكم', subtitle: 'نظرة على الحركة والتحصيل', active: '/app', content, flash, error });
}

// ------------------------------------------------------------------ shipments
// One pager for every list: previous, next, the page you are on and the number of
// pages, carrying the current filters and the language so page 3 stays filtered.
import { unit } from '../plural.js';

export function pager({ page, pageSize, total, filters = {}, base }) {
  const pages = Math.max(1, Math.ceil((total || 0) / pageSize));
  if (pages <= 1) return '';
  const link = (target) => {
    const qs = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) qs.set(key, value);
    if (target > 1) qs.set('page', String(target));
    if (getLang() === 'en') qs.set('lang', 'en');
    const q = qs.toString();
    return q ? `${base}?${q}` : base;
  };
  const label = (p) => (getLang() === 'en' ? `Page ${num(p)} of ${num(pages)}` : `صفحة ${num(p)} من ${num(pages)}`);
  const prev = page > 1
    ? `<a class="btn btn-sm btn-outline" href="${link(page - 1)}">${getLang() === 'en' ? 'Previous' : 'السابق'}</a>`
    : `<span class="btn btn-sm btn-outline" aria-disabled="true" style="opacity:.45;pointer-events:none">${getLang() === 'en' ? 'Previous' : 'السابق'}</span>`;
  const next = page < pages
    ? `<a class="btn btn-sm btn-outline" href="${link(page + 1)}">${getLang() === 'en' ? 'Next' : 'التالي'}</a>`
    : `<span class="btn btn-sm btn-outline" aria-disabled="true" style="opacity:.45;pointer-events:none">${getLang() === 'en' ? 'Next' : 'التالي'}</span>`;
  return `<div class="pager" style="display:flex;gap:10px;align-items:center;justify-content:center;padding:14px 0">${prev}<span class="muted">${label(page)}</span>${next}</div>`;
}

const SHIPMENT_FORMS = { one: 'شحنة', two: 'شحنتان', few: 'شحنات', many: 'شحنة', enOne: 'shipment', enMany: 'shipments' };

export function shipmentsPage({ user, rows, count, page = 1, pageSize = 24, statuses, cities, customers = [], filters, flash, error }) {
  const content = `
  <div class="card">
    <div class="card-head"><h3>${getLang() === 'en' ? 'Shipments' : 'الشحنات'} · ${esc(count === 2 && getLang() !== 'en' ? unit(count, SHIPMENT_FORMS) : `${num(count)} ${unit(count, { ...SHIPMENT_FORMS, english: getLang() === 'en' })}`)}</h3><span class="muted">${getLang() === 'en' ? `showing ${num(rows.length)} of ${num(count)}` : `بتعرض ${num(rows.length)} من ${num(count)}`}</span></div>
    <form class="filters" method="get" action="/app/shipments">
      <div class="search-box">${icon('search', 16)}<input name="q" value="${esc(filters.q)}" placeholder="ابحث برقم الشحنة أو العنوان أو العميل" /></div>
      <select name="status"><option value="">كل الحالات</option>${statuses.map((s) => `<option value="${esc(s)}"${filters.status === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <select name="city"><option value="">كل المدن</option>${cities.map((c) => `<option value="${esc(c)}"${filters.city === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <button class="btn btn-primary btn-sm" type="submit">تطبيق</button>
    </form>
    ${table(['الشحنة', 'العميل', 'المسار', 'السائق', 'الكراتين', 'التحصيل', 'الحالة', ''], rows.map((r) => `<tr>
      <td><a href="/app/shipment/${r.id}"><b>${esc(r.code)}</b></a><div class="cell-muted">${arDayMonth(r.created_at)}</div></td>
      <td>${r.company ? esc(r.company) : `<span class="badge badge-bad">${getLang() === 'en' ? 'Missing customer' : 'عميل غير موجود'}</span>`}</td>
      <td>${routeText(r.from_city, r.to_city)}</td>
      <td>${esc(r.driver || '—')}<div class="cell-muted"><span class="plate">${esc(plateText(r.plate, getLang()))}</span></div></td>
      <td>${num(r.parcels)}</td>
      <td class="money">${r.cod_amount ? money(r.cod_amount) : '—'}</td>
      <td>${badge(r.status)}</td>
      <td><a class="btn btn-sm btn-outline" href="/app/shipments/${r.id}/delete">${getLang() === 'en' ? 'Delete' : 'حذف'}</a></td>
    </tr>`))}
    ${pager({ page, pageSize, total: count, filters, base: '/app/shipments' })}
  </div>
  <div class="card">
    <div class="card-head"><h3>إضافة شحنة</h3></div>
    <form method="post" action="/app/shipments" class="form-grid">
      <label class="field"><span>العميل</span><select name="customer_id">${customers.map((c) => `<option value="${c.id}">${esc(c.company)}</option>`).join('')}</select></label>
      <label class="field"><span>من مدينة</span><input name="from_city" value="${getLang() === 'en' ? 'Cairo' : 'القاهرة'}" required /></label>
      <label class="field"><span>إلى مدينة</span><input name="to_city" value="${getLang() === 'en' ? 'Giza' : 'الجيزة'}" required /></label>
      <label class="field"><span>العنوان</span><input name="address" required /></label>
      <label class="field"><span>عدد الكراتين</span><input name="parcels" type="number" min="1" value="3" required /></label>
      <label class="field"><span>التحصيل (ج.م)</span><input name="cod_amount" type="number" min="0" step="50" value="0" /></label>
      <label class="field"><span>موعد التسليم</span><input name="promised_at" type="date" required /></label>
      <button class="btn btn-primary" type="submit">إضافة</button>
    </form>
  </div>`;
  return appShell({ user, title: 'الشحنات', subtitle: 'كل شحنة وحالتها ومسارها', active: '/app/shipments', content, flash, error });
}

// ------------------------------------------------------------------ shipment detail
export function shipmentPage({ user, row, stops, events, pod, cash, flash, error }) {
  const content = `
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>شحنة ${esc(row.code)}</h3>${badge(row.status)}</div>
      <div class="detail-meta">
        <div><span>العميل</span><b>${esc(row.company)}</b></div>
        <div><span>المسار</span><b>${routeText(row.from_city, row.to_city)}</b></div>
        <div><span>العنوان</span><b>${esc(row.address)}</b></div>
        <div><span>الكراتين</span><b>${num(row.parcels)} · ${num(row.weight_kg)} كجم</b></div>
        <div><span>السائق</span><b>${esc(row.driver || 'لم يُسند')}</b></div>
        <div><span>المركبة</span><b>${esc(row.vehicle_type || '—')} <span class="plate">${esc(plateText(row.plate, getLang()))}</span></b></div>
        <div><span>الموعد</span><b>${arDateTime(row.promised_at)}</b></div>
        <div><span>التحصيل</span><b>${row.cod_amount ? money(row.cod_amount) : 'بدون تحصيل'}</b></div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>المحطات</h3></div>
      ${stops.map((s) => `<div class="stat-line"><span>${num(s.seq)}. ${esc(s.address)} · ${esc(s.city)}</span>${badge(s.status)}</div>`).join('')}
      <div class="card-head" style="margin-top:18px"><h3>إثبات التسليم</h3></div>
      ${pod ? `<div class="stat-line"><span>وقّع: ${esc(pod.signed_by)}</span><b>${arDateTime(pod.at)}</b></div><p class="muted">${esc(pod.note)}</p>` : '<p class="muted">لا يوجد توقيع بعد.</p>'}
      ${cash ? `<div class="stat-line"><span>تحصيل ${money(cash.amount)}</span>${badge(cash.status)}</div>` : ''}
    </div>
  </div>
  <div class="card">
    <div class="card-head"><h3>سجل التتبع</h3></div>
    ${events.map((e) => `<div class="stat-line"><span><b>${esc(e.label)}</b> · ${esc(e.note)}</span><b>${arDateTime(e.at)}</b></div>`).join('')}
  </div>`;
  return appShell({ user, title: `شحنة ${row.code}`, subtitle: row.company, active: '/app/shipments', content, flash, error });
}

// ------------------------------------------------------------------ dispatch
export function dispatchPage({ user, rows, pipeline, flash, error }) {
  const content = `
  ${kpiGrid(pipeline.map((p) => [p.status, num(p.n), 'شحنة']))}
  <div class="card">
    <div class="card-head"><h3>شحنات محتاجة توزيع</h3><span class="muted">${num(rows.length)} شحنة في القائمة</span></div>
    ${table(['الشحنة', 'العميل', 'المدينة', 'المركبة', 'الموعد', 'الحالة'], rows.map((r) => `<tr>
      <td><a href="/app/shipment/${r.id}"><b>${esc(r.code)}</b></a></td>
      <td>${r.company ? esc(r.company) : `<span class="badge badge-bad">${getLang() === 'en' ? 'Missing customer' : 'عميل غير موجود'}</span>`}</td>
      <td>${esc(r.to_city)}</td>
      <td><span class="plate">${esc(r.plate ? plateText(r.plate, getLang()) : 'لم تُسند')}</span><div class="cell-muted">${esc(r.driver || '')}</div></td>
      <td>${arDateTime(r.promised_at)}</td>
      <td>${badge(r.status)}</td>
    </tr>`))}
  </div>`;
  return appShell({ user, title: 'التوزيع', subtitle: 'توزيع الشحنات على السائقين', active: '/app/dispatch', content, flash, error });
}

// ------------------------------------------------------------------ driver app (in dashboard)
export function driverAppPage({ user, queue, driver, stats, flash, error }) {
  const content = `
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>شاشة السائق</h3><span class="muted">نفس اللي بيشوفه السائق على الموبايل</span></div>
      <p class="muted">تطبيق السائق بيعرض رحلة اليوم والمحطات، ويسمح بتأكيد التسليم وتوقيع المستلم وبلاغ عطل. الشاشة الحقيقية على المسار <b>/m/driver</b>.</p>
      ${table(['الشحنة', 'المدينة', 'الموعد', 'الحالة'], queue.slice(0, 8).map((q) => `<tr>
        <td><a href="/app/shipment/${q.id}"><b>${esc(q.code)}</b></a></td>
        <td>${esc(q.to_city)}</td>
        <td>${arTime(q.promised_at)}</td>
        <td>${badge(q.status)}</td>
      </tr>`))}
      <a class="btn btn-primary btn-sm" href="/m/driver">افتح تطبيق السائق</a>
    </div>
    <div class="card">
      <div class="card-head"><h3>${getLang() === 'en' ? 'Driver summary' : 'ملخص السائق'}</h3></div>
      <div class="detail-meta">
        <div><span>الاسم</span><b>${esc(driver ? driver.name : '—')}</b></div>
        <div><span>التقييم</span><b>${driver ? driver.rating : '—'}</b></div>
        <div><span>رحلات مكتملة</span><b>${driver ? num(driver.trips) : '—'}</b></div>
        <div><span>تسليمات اليوم</span><b>${num(stats.done)}</b></div>
        <div><span>نقدية معلقة</span><b>${money(stats.cash)}</b></div>
        <div><span>الحالة</span><b>${driver ? driver.status : '—'}</b></div>
      </div>
      <a class="btn btn-outline btn-sm btn-block" href="/m/driver">تطبيق السائق</a>
      <a class="btn btn-outline btn-sm btn-block" href="/m/customer" style="margin-top:8px">تطبيق العميل</a>
    </div>
  </div>`;
  return appShell({ user, title: 'تطبيق السائق', subtitle: 'شاشة السائق وتطبيق العميل', active: '/app/driver-app', content, flash, error });
}

// ------------------------------------------------------------------ tracking
export function trackingPage({ user, feed, inTransit, flash, error }) {
  const content = `
  ${kpiGrid([['شحنات في الطريق', num(inTransit), 'على الشبكة الآن']])}
  <div class="card">
    <div class="card-head"><h3>أحدث أحداث التتبع</h3><span class="muted">لحظي</span></div>
    ${table(['الوقت', 'الشحنة', 'الحدث', 'المدينة', 'الحالة'], feed.map((e) => `<tr>
      <td>${arDateTime(e.at)}<div class="cell-muted">${minutesAgo(e.at)}</div></td>
      <td><a href="/app/shipment/${e.shipment_id}"><b>${esc(e.code)}</b></a></td>
      <td>${esc(e.label)}</td>
      <td>${esc(e.to_city)}</td>
      <td>${badge(e.status)}</td>
    </tr>`))}
  </div>`;
  return appShell({ user, title: 'التتبع', subtitle: 'كل حركة على الشحنات', active: '/app/tracking', content, flash, error });
}

// ------------------------------------------------------------------ pod
export function podPage({ user, rows, stats, flash, error }) {
  const content = `
  ${kpiGrid([
    ['تسليمات آخر ١٤ يوم', num(stats.delivered), ''],
    ['توقيعات محفوظة', num(stats.signed), ''],
    ['نسبة الإثبات', pct(stats.rate), 'من التسليمات'],
  ])}
  <div class="card">
    <div class="card-head"><h3>إثباتات التسليم</h3></div>
    ${table(['الشحنة', 'وقّع', 'الوقت', 'المدينة', 'ملاحظة'], rows.map((p) => `<tr>
      <td><a href="/app/shipment/${p.shipment_id}"><b>${esc(p.code)}</b></a><div class="cell-muted">${esc(p.company)}</div></td>
      <td>${esc(p.signed_by)}</td>
      <td>${arDateTime(p.at)}</td>
      <td>${esc(p.to_city)}</td>
      <td class="cell-muted">${esc(p.note)}</td>
    </tr>`))}
  </div>`;
  return appShell({ user, title: 'إثبات التسليم', subtitle: 'توقيع المستلم ووقت التسليم', active: '/app/pod', content, flash, error });
}

// ------------------------------------------------------------------ cash
export function cashPage({ user, rows, summary, flash, error }) {
  const content = `
  ${kpiGrid([
    ['نقدية معلقة', money(summary.held), `${num(summary.heldCount)} شحنة`],
    ['محصّلة', money(summary.collected), 'مسلّمة للخزنة'],
    ['إجمالي', money(summary.held + summary.collected), 'كل التحصيلات'],
  ])}
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>التحصيل حسب السائق</h3></div>
      ${table(['السائق', 'إجمالي', 'معلق'], summary.byDriver.map((d) => `<tr><td>${esc(d.driver)}</td><td class="money">${money(d.total)}</td><td class="money">${money(d.held)}</td></tr>`))}
    </div>
    <div class="card">
      <div class="card-head"><h3>آخر التحصيلات</h3></div>
      ${table(['الشحنة', 'السائق', 'المبلغ', 'الحالة'], rows.map((c) => `<tr>
        <td><a href="/app/shipment/${c.shipment_id}"><b>${esc(c.code)}</b></a></td>
        <td>${esc(c.driver)}</td>
        <td class="money">${money(c.amount)}</td>
        <td>${badge(c.status)}</td>
      </tr>`))}
    </div>
  </div>`;
  return appShell({ user, title: 'تحصيل النقدية', subtitle: 'نقدية السائقين والخزنة', active: '/app/cash', content, flash, error });
}

// ------------------------------------------------------------------ fleet
export function fleetPage({ user, rows, mix, statuses, filters, flash, error }) {
  const content = `
  ${kpiGrid(mix.map((m) => [m.type, num(m.n), `${num(m.active)} نشطة`]))}
  <div class="card">
    <div class="card-head"><h3>المركبات</h3><span class="muted">${rows.total != null && rows.length < rows.total
      ? (getLang() === 'en' ? `showing the first ${num(rows.length)} of ${num(rows.total)}` : `بتعرض أول ${num(rows.length)} من ${num(rows.total)}`)
      : ''}</span>
      <form class="filters" method="get" action="/app/fleet">
        <select name="status"><option value="">كل الحالات</option>${statuses.map((s) => `<option value="${esc(s)}"${filters.status === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
        <button class="btn btn-primary btn-sm" type="submit">تصفية</button>
      </form>
    </div>
    ${table(['المركبة', 'النوع', 'الموديل', 'السائق', 'العداد', 'آخر صيانة', 'الحالة', ''], rows.map((v) => `<tr>
      <td><b>${esc(v.code)}</b><div class="cell-muted"><span class="plate">${esc(plateText(v.plate, getLang()))}</span></div></td>
      <td>${vehicleIcon(v.type, 15)} ${esc(v.type)}</td>
      <td>${esc(v.model)} <span class="cell-muted">${num(v.year)}</span></td>
      <td>${esc(v.driver || 'بدون سائق')}<div class="cell-muted">${esc(v.driver_phone || '')}</div></td>
      <td>${num(v.odometer)} كم</td>
      <td>${arDayMonth(v.last_service)}</td>
      <td>${badge(v.status)}</td>
      <td><a class="btn btn-sm btn-outline" href="/app/fleet/${v.id}/delete">${getLang() === 'en' ? 'Delete' : 'حذف'}</a></td>
    </tr>`))}
  </div>
  <div class="card">
    <div class="card-head"><h3>إضافة مركبة</h3></div>
    <form method="post" action="/app/fleet" class="form-grid">
      <label class="field"><span>اللوحة</span><input name="plate" required /></label>
      <label class="field"><span>النوع</span><select name="type">${[["فان", "Van"], ["نقل", "Truck"], ["موتوسيكل", "Motorbike"], ["تريلا", "Trailer"], ["مبرد", "Reefer"]].map(([v, en]) => `<option value="${v}">${getLang() === 'en' ? en : v}</option>`).join('')}</select></label>
      <label class="field"><span>الموديل</span><input name="model" required /></label>
      <label class="field"><span>سنة الصنع</span><input name="year" type="number" min="2000" max="2026" value="2024" required /></label>
      <label class="field"><span>الحمولة (كجم)</span><input name="capacity_kg" type="number" min="40" step="10" value="1200" required /></label>
      <label class="field"><span>العداد (كم)</span><input name="odometer" type="number" min="0" step="10" value="0" /></label>
      <label class="field"><span>الحالة</span><select name="status"><option value="نشطة">نشطة</option><option value="صيانة">صيانة</option><option value="متوقفة">متوقفة</option></select></label>
      <button class="btn btn-primary" type="submit">إضافة</button>
    </form>
  </div>`;
  return appShell({ user, title: 'الأسطول', subtitle: 'المركبات والسائقين', active: '/app/fleet', content, flash, error });
}

// ------------------------------------------------------------------ customers
export function customersPage({ user, rows, flash, error }) {
  const content = `
  <div class="card">
    <div class="card-head"><h3>العملاء</h3><span class="muted">${num(rows.length)} عميل</span></div>
    ${table(['العميل', 'الشركة', 'المدينة', 'الهاتف', 'الشحنات', 'إجمالي الرسوم', 'رصيد مستحق'], rows.map((c) => `<tr>
      <td><b>${esc(c.name)}</b></td>
      <td>${esc(c.company)}</td>
      <td>${esc(c.city)}</td>
      <td dir="ltr" style="text-align:right">${esc(c.phone)}</td>
      <td>${num(c.orders)}</td>
      <td class="money">${money(c.spend)}</td>
      <td class="money">${c.balance ? money(c.balance) : '—'}</td>
    </tr>`))}
  </div>`;
  return appShell({ user, title: 'العملاء', subtitle: 'تجار وعملاء الشحن', active: '/app/customers', content, flash, error });
}

// ------------------------------------------------------------------ reports
export function reportsPage({ user, byCity, byDriver, byDay, flash, error }) {
  const content = `
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>التسليم حسب المدينة</h3></div>
      ${table(['المدينة', 'شحنات', 'في الموعد'], byCity.map((c) => `<tr><td>${esc(c.city)}</td><td>${num(c.n)}</td><td>${pct((c.ontime / c.n) * 100)}</td></tr>`))}
    </div>
    <div class="card">
      <div class="card-head"><h3>أفضل السائقين</h3></div>
      ${table(['السائق', 'رحلات', 'في الموعد'], byDriver.map((d) => `<tr><td>${esc(d.driver)}</td><td>${num(d.trips)}</td><td>${pct((d.ontime / d.trips) * 100)}</td></tr>`))}
    </div>
  </div>
  <div class="card">
    <div class="card-head"><h3>آخر ٨ أيام</h3></div>
    ${table(['اليوم', 'تسليمات', 'رسوم'], byDay.map((d) => `<tr><td>${arDayMonth(d.day)}</td><td>${num(d.n)}</td><td class="money">${money(d.fees)}</td></tr>`))}
  </div>`;
  return appShell({ user, title: 'التقارير', subtitle: 'أداء التسليم والتحصيل', active: '/app/reports', content, flash, error });
}

// ------------------------------------------------------------------ admin
export function adminPage({ user, rows, stats, settings, flash, error }) {
  const content = `
  ${kpiGrid([
    ['مركبات', num(stats.vehicles), ''],
    ['سائقين', num(stats.drivers), ''],
    ['عملاء', num(stats.customers), ''],
    ['شحنات', num(stats.shipments), ''],
  ])}
  <div class="grid-2">
    <div class="card">
      <div class="card-head"><h3>إعدادات التشغيل</h3></div>
      <form method="post" action="/app/admin" class="form-grid">
        <label class="field"><span>سعر الاستلام الأساسي (ج.م)</span><input name="base_fee" value="${esc(settings.base_fee)}" /></label>
        <label class="field"><span>سعر الكرتون (ج.م)</span><input name="per_parcel" value="${esc(settings.per_parcel)}" /></label>
        <label class="field"><span>هاتف الدعم</span><input name="support_phone" value="${esc(settings.support_phone)}" /></label>
        <label class="field"><span>بريد الدعم</span><input name="support_email" value="${esc(settings.support_email)}" /></label>
        <button class="btn btn-primary" type="submit">حفظ الإعدادات</button>
      </form>
    </div>
    <div class="card">
      <div class="card-head"><h3>المستخدمون</h3></div>
      ${table(['الاسم', 'البريد', 'الصلاحية'], rows.map((u) => `<tr><td>${esc(u.name)}</td><td dir="ltr" style="text-align:right">${esc(u.email)}</td><td>${esc(u.job_title)}</td></tr>`))}
      <div class="card-head" style="margin-top:18px"><h3>حجم البيانات</h3></div>
      <div class="stat-line"><span>محطات مسجلة</span><b>${num(stats.stops)}</b></div>
      <div class="stat-line"><span>أحداث تتبع</span><b>${num(stats.events)}</b></div>
      <div class="stat-line"><span>إثباتات تسليم</span><b>${num(stats.pods)}</b></div>
      <div class="stat-line"><span>إجمالي الرسوم المحصلة</span><b>${money(stats.fees)}</b></div>
    </div>
  </div>`;
  return appShell({ user, title: 'الإدارة', subtitle: 'إعدادات النظام والمستخدمين', active: '/app/admin', content, flash, error });
}

// ------------------------------------------------------------------ staff
export function staffPage({ user, rows, flash, error }) {
  const content = `
  <div class="card">
    <div class="card-head"><h3>الموظفون</h3><span class="muted">${getLang() === 'en' ? `${num(rows.length)} accounts` : esc(arCount(rows.length, 'حساب', 'حسابان', 'حسابات', 'حساب'))}</span></div>
    ${table(['الاسم', 'البريد', 'الصلاحية', ''], rows.map((u) => `<tr>
      <td><b>${esc(u.name)}</b>${u.id === user.id ? ' <span class="badge badge-info">أنت</span>' : ''}</td>
      <td dir="ltr" style="text-align:right">${esc(u.email)}</td>
      <td>${esc(u.job_title)}</td>
      <td>${u.id === user.id ? '' : `<a class="btn btn-sm btn-outline" href="/app/staff/${u.id}/delete">${getLang() === 'en' ? 'Delete' : 'حذف'}</a>`}</td>
    </tr>`))}
  </div>
  <div class="card">
    <div class="card-head"><h3>إضافة موظف</h3></div>
    <form method="post" action="/app/staff" class="form-grid">
      <label class="field"><span>الاسم</span><input name="name" required /></label>
      <label class="field"><span>البريد</span><input name="email" type="email" dir="ltr" required /></label>
      <label class="field"><span>كلمة المرور (٦ أحرف على الأقل)</span><input name="password" type="password" dir="ltr" minlength="6" required /></label>
      <label class="field"><span>الهاتف</span><input name="phone" dir="ltr" /></label>
      <label class="field"><span>الصلاحية</span><select name="role"><option value="admin">مدير الحركة</option><option value="driver">سائق توصيل</option></select></label>
      <button class="btn btn-primary" type="submit">إضافة</button>
    </form>
  </div>`;
  return appShell({ user, title: 'الموظفون', subtitle: 'حسابات الفريق والصلاحيات', active: '/app/staff', content, flash, error });
}
