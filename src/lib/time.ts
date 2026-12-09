import type { Language } from '../types';

export const uid = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

const pad = (n: number) => String(n).padStart(2, '0');

/** yyyy-mm-dd in the device's local time zone */
export const dayKey = (d: Date | string = new Date()) => {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};

/** value for <input type="datetime-local"> */
export const toInputDateTime = (d: Date | string = new Date()) => {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${dayKey(x)}T${pad(x.getHours())}:${pad(x.getMinutes())}`;
};

export const hhmmToMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
};

/** Date for a HH:mm time on the day given by a yyyy-mm-dd key */
export const atTime = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00`);

export const localeFor = (lang: Language) => (lang === 'hi' ? 'hi-IN' : lang === 'ne' ? 'ne-NP' : 'en-IN');

export const fmtDate = (d: string | Date, lang: Language, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat(localeFor(lang), opts).format(typeof d === 'string' ? new Date(d) : d);

export const fmtTime = (d: string | Date, lang: Language) =>
  new Intl.DateTimeFormat(localeFor(lang), { hour: 'numeric', minute: '2-digit' }).format(typeof d === 'string' ? new Date(d) : d);

export const fmtHHMM = (hhmm: string, lang: Language) => fmtTime(atTime(dayKey(), hhmm), lang);

export const fmtDateTime = (d: string | Date, lang: Language) =>
  new Intl.DateTimeFormat(localeFor(lang), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(
    typeof d === 'string' ? new Date(d) : d,
  );

export const fmtWeekday = (d: string | Date, lang: Language) =>
  new Intl.DateTimeFormat(localeFor(lang), { weekday: 'long', day: 'numeric', month: 'long' }).format(typeof d === 'string' ? new Date(d) : d);

export const fmtNumber = (n: number, lang: Language, digits = 0) =>
  new Intl.NumberFormat(localeFor(lang), { maximumFractionDigits: digits }).format(n);

export const fmtRelative = (d: string | Date, lang: Language, now = new Date()) => {
  const diff = (new Date(d).getTime() - now.getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(localeFor(lang), { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  return rtf.format(Math.round(diff / 86400), 'day');
};

export const fmtDuration = (ms: number, lang: Language) => {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const n = (x: number) => new Intl.NumberFormat(localeFor(lang), { minimumIntegerDigits: 2 }).format(x);
  return h ? `${new Intl.NumberFormat(localeFor(lang)).format(h)}:${n(m)}:${n(s)}` : `${n(m)}:${n(s)}`;
};

export const addMinutes = (d: Date, m: number) => new Date(d.getTime() + m * 60000);
export const daysAgo = (n: number, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() - n);
  return d;
};
