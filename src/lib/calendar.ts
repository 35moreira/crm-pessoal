import { addDays, fromDateKey, weekdayOf } from "./dates";
import type { AppData, DateKey, ID, Time } from "./types";

export type CalItem = {
  kind: "aula" | "tarefa" | "fatura" | "evento";
  id: ID;
  date: DateKey;
  time?: Time;
  endTime?: Time;
  title: string;
  color?: string;
  done?: boolean;
};

export function calendarItems(data: AppData, from: DateKey, to: DateKey): CalItem[] {
  const out: CalItem[] = [];
  const inRange = (d?: string) => !!d && d >= from && d <= to;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const wd = weekdayOf(fromDateKey(d));
    for (const s of data.classSlots) {
      if (s.weekday !== wd) continue;
      const sub = data.subjects.find((x) => x.id === s.subjectId);
      out.push({ kind: "aula", id: s.id, date: d, time: s.start, endTime: s.end, title: sub?.name ?? "Aula", color: sub?.color });
    }
  }
  for (const t of data.tasks) if (inRange(t.due)) out.push({ kind: "tarefa", id: t.id, date: t.due!, time: t.dueTime, title: t.title, done: t.done });
  for (const i of data.invoices)
    if (i.status === "pendente" && inRange(i.dueDate)) out.push({ kind: "fatura", id: i.id, date: i.dueDate, title: i.client });
  for (const e of data.events) if (inRange(e.date)) out.push({ kind: "evento", id: e.id, date: e.date, time: e.time, title: e.title });
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
}
