import { addDays, timeToMinutes, toDateKey } from "./dates";
import type { CalEvent } from "./types";

// sem hora de fim, um evento conta como a decorrer durante 1 hora
const DEFAULT_MIN = 60;

export const eventEnd = (e: CalEvent) => (e.endTime ? timeToMinutes(e.endTime) : timeToMinutes(e.time!) + DEFAULT_MIN);

// evento a decorrer agora e o próximo com hora, até 60 dias à frente
export function eventNowAndNext(events: CalEvent[], now: Date): { current: CalEvent | null; next: CalEvent | null } {
  const today = toDateKey(now);
  const horizon = addDays(today, 60);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const timed = events
    .filter((e) => e.time && e.date >= today && e.date <= horizon)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time!.localeCompare(b.time!));
  const current = timed.find((e) => e.date === today && timeToMinutes(e.time!) <= nowMin && nowMin < eventEnd(e)) ?? null;
  const next = timed.find((e) => e.date > today || timeToMinutes(e.time!) > nowMin) ?? null;
  return { current, next };
}
