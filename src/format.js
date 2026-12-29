const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function num(value) {
  return nf.format(Number(value || 0));
}

export function money(value) {
  return `${nf.format(Math.round(Number(value || 0)))} ج.م`;
}

export function pct(value) {
  return `${nf.format(Math.round(Number(value || 0)))}%`;
}

export function isoDay(offset = 0) {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function arDayMonth(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export function arWeekday(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  return DAYS[new Date(y, m - 1, d).getDay()];
}

export function arDate(input) {
  const d = new Date(input);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function arTime(input) {
  const d = new Date(input);
  const h = d.getHours();
  const mm = String(d.getMinutes()).padStart(2, '0');
  const suffix = h < 12 ? 'ص' : 'م';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${mm} ${suffix}`;
}

export function arDateTime(input) {
  const d = new Date(input);
  return `${arDayMonth(d.toISOString())} · ${arTime(d)}`;
}

export function minutesAgo(input) {
  const diff = Math.max(1, Math.round((Date.now() - new Date(input).getTime()) / 60000));
  if (diff < 60) return `قبل ${diff} دقيقة`;
  const h = Math.round(diff / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  return `قبل ${Math.round(h / 24)} يوم`;
}

export { MONTHS, DAYS };
