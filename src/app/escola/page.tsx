"use client";

import { useState } from "react";
import { CalendarArrowDown, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dialogs";
import { addDays, fromDateKey, startOfWeekKey, toDateKey } from "@/lib/dates";
import { mySchedule } from "@/lib/my-schedule";
import { Btn, Card, CardHeader, EmptyState, IconButton, ListItem, PageHead, StatusPill } from "@/components/kit";
import { SubjectDialog } from "@/features/school/forms";
import { Timetable } from "@/features/school/timetable";
import { TaskDialog, type TaskDraft } from "@/features/tasks/task-form";
import { TaskRow } from "@/features/tasks/task-row";
import { currentAndNext } from "@/lib/school";
import { compareTasks } from "@/lib/tasks";
import { useNow } from "@/lib/use-now";
import type { Subject } from "@/lib/types";
import { actions, useApp } from "@/store";

export default function EscolaPage() {
  const now = useNow();
  const subjects = useApp((s) => s.subjects);
  const slots = useApp((s) => s.classSlots);
  const tasks = useApp((s) => s.tasks);
  const [subjectDlg, setSubjectDlg] = useState<{ subject?: Subject } | null>(null);
  const [taskPreset, setTaskPreset] = useState<TaskDraft | null>(null);
  const [weekStart, setWeekStart] = useState(() => startOfWeekKey(toDateKey(now)));
  const [importing, setImporting] = useState(false);
  const fmt = (k: string) => fromDateKey(k).toLocaleDateString("pt-PT", { day: "numeric", month: "short" }).replace(".", "");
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
          <CardHeader
            title="Horário"
            meta={`${fmt(weekStart)} – ${fmt(addDays(weekStart, 5))}`}
            action={
              <div style={{ display: "flex", gap: 8 }}>
                {!slots.some((s) => s.date) && (
                  <Btn variant="primary" onClick={() => setImporting(true)}>
                    <CalendarArrowDown className="size-4" strokeWidth={1.5} /> Importar o meu horário
                  </Btn>
                )}
                <IconButton icon={ChevronLeft} label="Semana anterior" onClick={() => setWeekStart((w) => addDays(w, -7))} />
                <Btn onClick={() => setWeekStart(startOfWeekKey(toDateKey(now)))}>Hoje</Btn>
                <IconButton icon={ChevronRight} label="Semana seguinte" onClick={() => setWeekStart((w) => addDays(w, 7))} />
              </div>
            }
          />
          <Timetable key={weekStart} now={now} weekStart={weekStart} />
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
      <ConfirmDialog
        open={importing}
        onOpenChange={setImporting}
        title="Importar o teu horário?"
        description="Troca as disciplinas e aulas atuais pelas 8 UCs do 1.º semestre (dez – fev) e junta os 6 exames de março às tarefas."
        confirmLabel="Importar"
        onConfirm={() => {
          actions().importSchedule(mySchedule());
          toast.success("Horário importado");
        }}
      />
      {subjectDlg && <SubjectDialog open onOpenChange={(o) => !o && setSubjectDlg(null)} subject={subjectDlg.subject} />}
      <TaskDialog open={taskPreset !== null} onOpenChange={(o) => !o && setTaskPreset(null)} preset={taskPreset ?? undefined} />
    </>
  );
}
