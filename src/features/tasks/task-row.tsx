"use client";

import { useState } from "react";
import { Clock, MoreHorizontal, Pencil, SunMedium, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Check, ListItem, type DotTone } from "@/components/kit";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { isOverdue, snooze } from "@/lib/tasks";
import type { Task } from "@/lib/types";
import { actions, useApp } from "@/store";
import { DueBadge } from "./due-badge";
import { TaskDialog } from "./task-form";

const AREA: Record<Task["area"], string> = { escola: "Escola", clientes: "Clientes", pessoal: "Pessoal" };
const KIND: Record<Task["kind"], string> = { tarefa: "", teste: "Teste · ", trabalho: "Trabalho · " };

export function taskDot(t: Task, now: Date): DotTone {
  if (t.done) return "muted";
  if (isOverdue(t, now)) return "red";
  if (t.area === "clientes") return "yellow";
  if (t.area === "escola") return "blue";
  return "muted";
}

export function TaskRow({ task, now, showCheck = true }: { task: Task; now: Date; showCheck?: boolean }) {
  const subjects = useApp((s) => s.subjects);
  const [edit, setEdit] = useState(false);
  const subject = subjects.find((s) => s.id === task.subjectId)?.name;
  const sub = [
    KIND[task.kind] + AREA[task.area] + (subject ? ` · ${subject}` : ""),
    task.dueTime ? `até às ${task.dueTime}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <ListItem
        lead={showCheck ? <Check checked={task.done} onChange={() => actions().toggleTask(task.id)} label={`Marcar ${task.title}`} /> : undefined}
        dot={showCheck ? undefined : taskDot(task, now)}
        title={task.title}
        sub={sub}
        done={task.done}
        onClick={() => setEdit(true)}
        end={
          <div style={{ display: "flex", alignItems: "center", gap: 8 }} onClick={(e) => e.stopPropagation()}>
            <DueBadge task={task} now={now} />
            <DropdownMenu>
              <DropdownMenuTrigger className="icon-btn row-actions" aria-label="Mais ações" style={{ boxShadow: "none" }}>
                <MoreHorizontal className="size-4" strokeWidth={1.5} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-44 rounded-xl">
                <DropdownMenuItem onClick={() => setEdit(true)}>
                  <Pencil strokeWidth={1.5} /> Editar
                </DropdownMenuItem>
                {!task.done && (
                  <>
                    <DropdownMenuItem
                      onClick={() => {
                        actions().update("tasks", task.id, snooze(task, "1h", new Date()));
                        toast("Adiada 1 hora");
                      }}
                    >
                      <Clock strokeWidth={1.5} /> Adiar 1 h
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        actions().update("tasks", task.id, snooze(task, "amanha", new Date()));
                        toast("Adiada para amanhã");
                      }}
                    >
                      <SunMedium strokeWidth={1.5} /> Adiar para amanhã
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => {
                    actions().remove("tasks", task.id);
                    toast("Tarefa apagada");
                  }}
                >
                  <Trash2 strokeWidth={1.5} /> Apagar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      />
      <TaskDialog open={edit} onOpenChange={setEdit} task={task} />
    </>
  );
}
