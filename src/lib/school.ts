import { addDays, fromDateKey, timeToMinutes, toDateKey, weekdayOf } from "./dates";
import type { ClassSlot, DateKey } from "./types";

export function currentAndNext(
  slots: ClassSlot[],
  now: Date,
): { current: ClassSlot | null; next: { slot: ClassSlot; date: DateKey } | null } {
  const today = toDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const wd = weekdayOf(now);
  const byStart = [...slots].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
  const current =
    byStart.find((s) => s.weekday === wd && timeToMinutes(s.start) <= nowMin && nowMin < timeToMinutes(s.end)) ?? null;
  for (let i = 0; i < 8; i++) {
    const date = addDays(today, i);
    const day = weekdayOf(fromDateKey(date));
    const slot = byStart.find((s) => s.weekday === day && (i > 0 || timeToMinutes(s.start) > nowMin));
    if (slot) return { current, next: { slot, date } };
  }
  return { current, next: null };
}
