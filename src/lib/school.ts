import { addDays, fromDateKey, timeToMinutes, toDateKey, weekdayOf } from "./dates";
import type { ClassSlot, DateKey } from "./types";

export const slotOn = (s: ClassSlot, date: DateKey) => (s.date ? s.date === date : s.weekday === weekdayOf(fromDateKey(date)));

// procura a próxima aula até 60 dias à frente (cobre férias)
export function currentAndNext(
  slots: ClassSlot[],
  now: Date,
): { current: ClassSlot | null; next: { slot: ClassSlot; date: DateKey } | null } {
  const today = toDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const byStart = [...slots].sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start));
  const current =
    byStart.find((s) => slotOn(s, today) && timeToMinutes(s.start) <= nowMin && nowMin < timeToMinutes(s.end)) ?? null;
  for (let i = 0; i < 60; i++) {
    const date = addDays(today, i);
    const slot = byStart.find((s) => slotOn(s, date) && (i > 0 || timeToMinutes(s.start) > nowMin));
    if (slot) return { current, next: { slot, date } };
  }
  return { current, next: null };
}
