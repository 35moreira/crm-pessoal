import { addDays, fromDateKey, weekdayOf } from "./dates";
import type { DateKey, Habit, HabitLog } from "./types";

export function isDue(h: Habit, date: DateKey): boolean {
  return h.weekdays.includes(weekdayOf(fromDateKey(date)));
}

export function streaks(h: Habit, logs: HabitLog[], today: DateKey): { current: number; best: number } {
  const done = new Set(logs.filter((l) => l.habitId === h.id).map((l) => l.date));
  if (!done.size || !h.weekdays.length) return { current: 0, best: 0 };
  const first = [...done].sort()[0];
  let run = 0;
  let best = 0;
  for (let d = first; d <= today; d = addDays(d, 1)) {
    if (!isDue(h, d)) continue;
    if (done.has(d)) best = Math.max(best, ++run);
    else if (d !== today) run = 0; // hoje por marcar não quebra a sequência
  }
  return { current: run, best };
}
