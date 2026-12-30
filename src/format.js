const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

// Every stored timestamp is formatted in the business timezone, never the host's.
export const TZ = 'Africa/Cairo';
const ZONE_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short',
});
const WEEKDAY = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
export function zoneParts(input) {
  if (typeof input === 'string') {
    const m = input.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    const hasZone = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(input);
    if (m && !hasZone) {
      const wd = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay();
      return { y: +m[1], m: +m[2], d: +m[3], h: +(m[4] || 0), min: +(m[5] || 0), wd };
    }
  }
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  const p = {};
  for (const part of ZONE_FMT.formatToParts(d)) if (part.type !== 'literal') p[part.type] = part.value;
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day), h: Number(p.hour), min: Number(p.minute), wd: WEEKDAY[p.weekday] };
}


export function num(value) {
  return nf.format(Number(value || 0));
}

export function money(value) {
  return `${nf.format(Math.round(Number(value || 0)))}\u00A0ج.م`;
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
  const z = zoneParts(input);
  return z ? `${z.d} ${MONTHS[z.m - 1]} ${z.y}` : '—';
}

export function arTime(input) {
  const z = zoneParts(input);
  if (!z) return '—';
  const suffix = z.h < 12 ? 'ص' : 'م';
  const hour = z.h % 12 === 0 ? 12 : z.h % 12;
  return `${hour}:${String(z.min).padStart(2, '0')} ${suffix}`;
}

export function arDateTime(input) {
  const z = zoneParts(input);
  if (!z) return '—';
  return `${z.d} ${MONTHS[z.m - 1]} · ${arTime(input)}`;
}

export function minutesAgo(input) {
  const diff = Math.max(1, Math.round((Date.now() - new Date(input).getTime()) / 60000));
  if (diff < 60) return `قبل ${diff} دقيقة`;
  const h = Math.round(diff / 60);
  if (h < 24) return `قبل ${h} ساعة`;
  return `قبل ${Math.round(h / 24)} يوم`;
}

export { MONTHS, DAYS };

const PLATE_LETTERS = { 'أ': 'A', 'ب': 'B', 'ج': 'J', 'د': 'D', 'س': 'S', 'ص': 'S', 'ع': 'A', 'ط': 'T', 'ق': 'Q', 'ك': 'K', 'م': 'M', 'ن': 'N', 'ه': 'H', 'و': 'W', 'ي': 'Y' };

export function plateText(plate, lang = 'ar') {
  const raw = String(plate || '').trim();
  if (!raw) return '—';
  if (lang !== 'en') return raw;
  const digits = raw.match(/\d+\s*$/)?.[0] || '';
  const letters = raw.replace(/\s*\d+\s*$/, '').trim();
  const latin = letters.split(/\s+/).map((c) => PLATE_LETTERS[c] || c).join('');
  return `${latin} ${digits}`.trim();
}

// Arabic agrees with the number in four ways, not two: one, the dual, the 3-to-10
// plural and the 11-and-up singular. The dual already means two, so it stands on
// its own without a number in front of it.
export function arCount(n, one, two, few, many) {
  const v = Math.abs(Number(n) || 0);
  if (v === 2) return two;
  return `${v} ${v >= 3 && v <= 10 ? few : v === 1 ? one : many}`;
}
