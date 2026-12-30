/** "Today" is fixed so the sample data always reads the same, as in the final mockup. */
export const TODAY = '2026-10-28';

/** Days until the next review, after each successful review. */
export const LADDER: readonly number[] = [1, 3, 7, 14, 30];

const toDate = (s: string): Date => new Date(s + 'T00:00:00Z');

export const isIsoDate = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toDate(s).getTime());

export function addDays(s: string, n: number): string {
  const d = toDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Whole days from a to b. */
export const diff = (a: string, b: string): number =>
  Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);

export const weekday = (s: string): number => toDate(s).getUTCDay();

export const fmt = (s: string, o: Intl.DateTimeFormatOptions): string =>
  toDate(s).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });

export const dayLong = (s: string) => fmt(s, { weekday: 'long', month: 'long', day: 'numeric' });
export const dayShort = (s: string) => fmt(s, { weekday: 'short', month: 'short', day: 'numeric' });
export const wkShort = (s: string) => fmt(s, { weekday: 'short' });
export const monthDay = (s: string) => fmt(s, { month: 'short', day: 'numeric' });

export function relShort(s: string): string {
  const d = diff(TODAY, s);
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d === -1) return 'yesterday';
  if (d > 1 && d < 7) return wkShort(s);
  return monthDay(s);
}

export function relPhrase(s: string): string {
  const d = diff(TODAY, s);
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d > 1 && d < 7) return 'on ' + fmt(s, { weekday: 'long' });
  return 'on ' + monthDay(s);
}

export function ago(s: string): string {
  const d = diff(s, TODAY);
  return d === 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago';
}
