import { addDays, fromDateKey, startOfWeekKey, toDateKey, toTime, timeToMinutes } from "./dates";
import type { Priority, Task, Time } from "./types";

/** Quando a tarefa vence: a hora limite, ou 23:59 do dia se não tiver hora. */
export function dueAt(t: Task): Date | null {
  if (!t.due) return null;
  const d = fromDateKey(t.due);
  const min = t.dueTime ? timeToMinutes(t.dueTime) : 23 * 60 + 59;
  d.setMinutes(min);
  return d;
}

export function minutesLeft(t: Task, now: Date): number | null {
  const d = dueAt(t);
  return d ? Math.round((d.getTime() - now.getTime()) / 60_000) : null;
}

export function isOverdue(t: Task, now: Date): boolean {
  if (t.done) return false;
  const d = dueAt(t);
  if (!d) return false;
  // Sem hora: só fica atrasada depois de o dia acabar.
  return t.dueTime ? d < now : t.due! < toDateKey(now);
}

const PRIORITY_RANK: Record<Priority, number> = { alta: 0, media: 1, baixa: 2 };

export function compareTasks(a: Task, b: Task): number {
  const da = dueAt(a)?.getTime() ?? Infinity;
  const db = dueAt(b)?.getTime() ?? Infinity;
  if (da !== db) return da - db;
  return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
}

export interface TaskBuckets {
  overdue: Task[];
  today: Task[];
  week: Task[];
  later: Task[];
  noDate: Task[];
  done: Task[];
}

export function bucketTasks(tasks: Task[], now: Date): TaskBuckets {
  const today = toDateKey(now);
  const sunday = addDays(startOfWeekKey(today), 6);
  const b: TaskBuckets = { overdue: [], today: [], week: [], later: [], noDate: [], done: [] };
  for (const t of tasks) {
    if (t.done) b.done.push(t);
    else if (!t.due) b.noDate.push(t);
    else if (isOverdue(t, now)) b.overdue.push(t);
    else if (t.due === today) b.today.push(t);
    else if (t.due <= sunday) b.week.push(t);
    else b.later.push(t);
  }
  for (const k of ["overdue", "today", "week", "later", "noDate"] as const) b[k].sort(compareTasks);
  b.done.sort((x, y) => (y.doneAt ?? "").localeCompare(x.doneAt ?? ""));
  return b;
}

export function snooze(t: Task, by: "1h" | "amanha", now: Date): { due: string; dueTime?: Time } {
  if (by === "1h") {
    const d = new Date(now.getTime() + 60 * 60_000);
    d.setSeconds(0, 0);
    return { due: toDateKey(d), dueTime: toTime(d) };
  }
  const due = addDays(toDateKey(now), 1);
  return t.dueTime ? { due, dueTime: t.dueTime } : { due };
}

/** Texto curto do prazo: "faltam 40 min", "atrasada 20 min", "amanhã 15:00". */
export function dueLabel(t: Task, now: Date): { text: string; late: boolean; soon: boolean } | null {
  const d = dueAt(t);
  if (!d || !t.due) return null;
  const today = toDateKey(now);
  const late = isOverdue(t, now);
  const fmtSpan = (min: number) => {
    const m = Math.abs(min);
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    if (h < 24) return r ? `${h} h ${r}` : `${h} h`;
    const days = Math.round(m / 1440);
    return `${days} ${days === 1 ? "dia" : "dias"}`;
  };
  if (late) {
    if (!t.dueTime) return { text: `atrasada desde ${t.due.slice(8)}/${t.due.slice(5, 7)}`, late, soon: false };
    return { text: `atrasada ${fmtSpan(minutesLeft(t, now)!)}`, late, soon: false };
  }
  if (t.due === today) {
    if (!t.dueTime) return { text: "hoje", late, soon: false };
    const left = minutesLeft(t, now)!;
    return { text: `faltam ${fmtSpan(left)}`, late, soon: left <= 60 };
  }
  if (t.due === addDays(today, 1)) return { text: `amanhã${t.dueTime ? ` ${t.dueTime}` : ""}`, late, soon: false };
  const days = Math.round((fromDateKey(t.due).getTime() - fromDateKey(today).getTime()) / 86_400_000);
  return { text: `daqui a ${days} dias`, late, soon: false };
}
