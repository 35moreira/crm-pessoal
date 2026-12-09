"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Btn, Card, CardHeader, EmptyState, PageHead, Seg, StatusPill } from "@/components/kit";
import { TaskDialog } from "@/features/tasks/task-form";
import { TaskRow } from "@/features/tasks/task-row";
import { bucketTasks } from "@/lib/tasks";
import { useNow } from "@/lib/use-now";
import type { Task } from "@/lib/types";
import { useApp } from "@/store";

type View = "hoje" | "semana" | "atrasadas" | "feitas";

function Group({ title, tasks, now }: { title: string; tasks: Task[]; now: Date }) {
  if (!tasks.length) return null;
  return (
    <>
      <div className="group-label">{title}</div>
      <div className="list">
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} now={now} />
        ))}
      </div>
    </>
  );
}

export default function TarefasPage() {
  const tasks = useApp((s) => s.tasks);
  const now = useNow();
  const [view, setView] = useState<View>("hoje");
  const [creating, setCreating] = useState(false);
  const b = bucketTasks(tasks, now);
  const empty =
    (view === "hoje" && !b.overdue.length && !b.today.length && !b.noDate.length) ||
    (view === "semana" && !b.week.length && !b.later.length) ||
    (view === "atrasadas" && !b.overdue.length) ||
    (view === "feitas" && !b.done.length);

  return (
    <>
      <PageHead
        title="Tarefas"
        soft={`${b.today.length + b.overdue.length} para hoje`}
        right={
          <>
            {b.overdue.length > 0 && <StatusPill tone="late">{b.overdue.length} {b.overdue.length === 1 ? "atrasada" : "atrasadas"}</StatusPill>}
            <Btn variant="primary" onClick={() => setCreating(true)}>
              <Plus className="size-4" strokeWidth={1.5} /> Nova tarefa
            </Btn>
          </>
        }
      />
      <div className="mc-grid">
        <Card span={12}>
          <CardHeader
            title={{ hoje: "Hoje", semana: "Esta semana", atrasadas: "Atrasadas", feitas: "Feitas" }[view]}
            action={
              <Seg<View>
                value={view}
                onChange={setView}
                options={[
                  { value: "hoje", label: "Hoje" },
                  { value: "semana", label: "Esta semana" },
                  { value: "atrasadas", label: `Atrasadas${b.overdue.length ? ` ${b.overdue.length}` : ""}` },
                  { value: "feitas", label: "Feitas" },
                ]}
              />
            }
          />
          {empty ? (
            <EmptyState
              title={view === "feitas" ? "Ainda não terminaste nada" : "Nada por aqui"}
              hint={view === "atrasadas" ? "Está tudo em dia" : "Cria uma tarefa e dá-lhe uma hora para virar lembrete"}
              action={view !== "atrasadas" && view !== "feitas" ? <Btn onClick={() => setCreating(true)}>Nova tarefa</Btn> : undefined}
            />
          ) : view === "hoje" ? (
            <>
              <Group title="Atrasadas" tasks={b.overdue} now={now} />
              <Group title="Hoje" tasks={b.today} now={now} />
              <Group title="Sem data" tasks={b.noDate} now={now} />
            </>
          ) : view === "semana" ? (
            <>
              <Group title="Até domingo" tasks={b.week} now={now} />
              <Group title="Mais tarde" tasks={b.later} now={now} />
            </>
          ) : view === "atrasadas" ? (
            <Group title="Atrasadas" tasks={b.overdue} now={now} />
          ) : (
            <Group title="Feitas" tasks={b.done} now={now} />
          )}
        </Card>
      </div>
      <TaskDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
