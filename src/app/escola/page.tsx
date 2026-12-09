"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Btn, Card, CardHeader, EmptyState, IconButton, ListItem, PageHead, StatusPill } from "@/components/kit";
import { SubjectDialog } from "@/features/school/forms";
import { Timetable } from "@/features/school/timetable";
import { TaskDialog, type TaskDraft } from "@/features/tasks/task-form";
import { TaskRow } from "@/features/tasks/task-row";
import { currentAndNext } from "@/lib/school";
import { compareTasks } from "@/lib/tasks";
import { useNow } from "@/lib/use-now";
import type { Subject } from "@/lib/types";
import { useApp } from "@/store";

export default function EscolaPage() {
  const now = useNow();
  const subjects = useApp((s) => s.subjects);
  const slots = useApp((s) => s.classSlots);
  const tasks = useApp((s) => s.tasks);
  const [subjectDlg, setSubjectDlg] = useState<{ subject?: Subject } | null>(null);
  const [taskPreset, setTaskPreset] = useState<TaskDraft | null>(null);
  const { current, next } = currentAndNext(slots, now);
  const nameOf = (id?: string) => subjects.find((s) => s.id === id)?.name;
  const deadlines = tasks.filter((t) => t.area === "escola" && t.kind !== "tarefa" && !t.done).sort(compareTasks);

  return (
    <>
      <PageHead
        title="Escola"
        soft={current ? `agora ${nameOf(current.subjectId) ?? ""}` : next ? `a seguir ${nameOf(next.slot.subjectId) ?? ""}` : undefined}
        right={
          <>
            <Btn onClick={() => setTaskPreset({ area: "escola", kind: "teste" })}>
              <Plus className="size-4" strokeWidth={1.5} /> Novo teste
            </Btn>
            <Btn variant="primary" onClick={() => setTaskPreset({ area: "escola", kind: "trabalho" })}>
              <Plus className="size-4" strokeWidth={1.5} /> Novo trabalho
            </Btn>
          </>
        }
      />
      <div className="mc-grid">
        <Card span={8}>
          <CardHeader title="Horário" meta="clica num espaço vazio para criar uma aula" />
          <Timetable now={now} />
        </Card>
        <div className="c4" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <section className="card">
            <CardHeader title="Testes e trabalhos" meta={`${deadlines.length}`} />
            {deadlines.length === 0 ? (
              <EmptyState title="Sem prazos" hint="Os testes e trabalhos aparecem aqui com contagem" />
            ) : (
              <div className="list">
                {deadlines.map((t) => (
                  <TaskRow key={t.id} task={t} now={now} showCheck={false} />
                ))}
              </div>
            )}
          </section>
          <section className="card">
            <CardHeader title="Disciplinas" meta={`${subjects.length}`} action={<IconButton icon={Plus} label="Nova disciplina" onClick={() => setSubjectDlg({})} />} />
            {subjects.length === 0 ? (
              <EmptyState title="Ainda sem disciplinas" action={<Btn onClick={() => setSubjectDlg({})}>Nova disciplina</Btn>} />
            ) : (
              <div className="list">
                {subjects.map((s) => (
                  <ListItem
                    key={s.id}
                    lead={<span style={{ width: 12, height: 12, borderRadius: 4, background: s.color, flex: "none" }} />}
                    title={s.name}
                    sub={s.teacher}
                    end={<StatusPill tone="neutral">{slots.filter((x) => x.subjectId === s.id).length} aulas</StatusPill>}
                    onClick={() => setSubjectDlg({ subject: s })}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
      {subjectDlg && <SubjectDialog open onOpenChange={(o) => !o && setSubjectDlg(null)} subject={subjectDlg.subject} />}
      <TaskDialog open={taskPreset !== null} onOpenChange={(o) => !o && setTaskPreset(null)} preset={taskPreset ?? undefined} />
    </>
  );
}
