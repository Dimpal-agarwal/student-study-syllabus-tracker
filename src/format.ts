export function fmtTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

export function fmtMin(m: number): string {
  if (m < 60) return m + ' min';
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export const ordinal = (n: number): string =>
  n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');

export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const plural = (n: number, w: string): string => `${n} ${w}${n === 1 ? '' : 's'}`;

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Escapes text for use inside HTML markup and attribute values. */
export const esc = (s: string | number): string => String(s).replace(/[&<>"']/g, c => ENTITIES[c]);

let counter = 0;
export const uid = (prefix: string): string => prefix + '-' + Date.now().toString(36) + (++counter).toString(36);
