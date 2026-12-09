import type { DateKey, Time, Weekday } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Meia-noite local do dia. */
export function fromDateKey(k: DateKey): Date {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** 0 = segunda … 6 = domingo. */
export function weekdayOf(d: Date): Weekday {
  return ((d.getDay() + 6) % 7) as Weekday;
}

export function timeToMinutes(t: Time): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(min: number): Time {
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

export function toTime(d: Date): Time {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function addDays(k: DateKey, n: number): DateKey {
  const d = fromDateKey(k);
  d.setDate(d.getDate() + n);
  return toDateKey(d);
}

/** Diferença em dias de calendário (b - a). */
export function daysBetween(a: DateKey, b: DateKey): number {
  return Math.round((fromDateKey(b).getTime() - fromDateKey(a).getTime()) / 86_400_000);
}

export function monthKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function yearKey(d: Date): string {
  return String(d.getFullYear());
}

/** Segunda-feira da semana de k. */
export function startOfWeekKey(k: DateKey): DateKey {
  return addDays(k, -weekdayOf(fromDateKey(k)));
}

export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + n, 1));
}
