"use client";

import { StatusPill } from "@/components/kit";
import { dueLabel } from "@/lib/tasks";
import type { Task } from "@/lib/types";

export function DueBadge({ task, now }: { task: Task; now: Date }) {
  if (task.done) return <StatusPill tone="done">Feito</StatusPill>;
  const l = dueLabel(task, now);
  if (!l) return null;
  if (l.late) return <StatusPill tone="late">{l.text}</StatusPill>;
  return <span className={`end ${l.soon ? "now" : ""}`}>{l.text}</span>;
}
