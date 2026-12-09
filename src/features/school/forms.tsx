"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FormDialog } from "@/components/dialogs";
import { Chips, Field, FormActions, formStyle, row2 } from "@/components/form";
import { timeToMinutes } from "@/lib/dates";
import type { ClassSlot, Subject, Weekday } from "@/lib/types";
import { actions, useApp } from "@/store";

export const SUBJECT_COLORS = ["#FFE171", "#D7E1FE", "#FF7162", "#FFC46B", "#C9E8D2", "#E8D5F5", "#F5D0C5", "#D9D6CF"];
export const WEEKDAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

export function SubjectDialog({ open, onOpenChange, subject }: { open: boolean; onOpenChange: (o: boolean) => void; subject?: Subject }) {
  const [name, setName] = useState(subject?.name ?? "");
  const [teacher, setTeacher] = useState(subject?.teacher ?? "");
  const [color, setColor] = useState(subject?.color ?? SUBJECT_COLORS[0]);
  const close = () => onOpenChange(false);
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={subject ? "Editar disciplina" : "Nova disciplina"}>
      <form
        style={formStyle}
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return toast.error("Escreve o nome");
          const data = { name: name.trim(), teacher: teacher.trim() || undefined, color };
          if (subject) actions().update("subjects", subject.id, data);
          else actions().add("subjects", data);
          close();
        }}
      >
        <Field label="Nome">
          <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Matemática A" />
        </Field>
        <Field label="Professor">
          <input className="input" value={teacher} onChange={(e) => setTeacher(e.target.value)} />
        </Field>
        <Field label="Cor" group>
          <div style={{ display: "flex", gap: 8 }}>
            {SUBJECT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Cor ${c}`}
                aria-pressed={c === color}
                onClick={() => setColor(c)}
                style={{ width: 28, height: 28, borderRadius: 999, background: c, boxShadow: c === color ? "0 0 0 2px var(--surface), 0 0 0 4px var(--ink)" : "inset 0 0 0 1px var(--line)" }}
              />
            ))}
          </div>
        </Field>
        <FormActions
          onCancel={close}
          submitLabel={subject ? "Guardar" : "Criar"}
          onDelete={
            subject
              ? () => {
                  const st = actions();
                  st.classSlots.filter((s) => s.subjectId === subject.id).forEach((s) => st.remove("classSlots", s.id));
                  st.remove("subjects", subject.id);
                  close();
                }
              : undefined
          }
        />
      </form>
    </FormDialog>
  );
}

export function SlotDialog({
  open,
  onOpenChange,
  slot,
  preset,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  slot?: ClassSlot;
  preset?: { weekday: Weekday; start: string };
}) {
  const subjects = useApp((s) => s.subjects);
  const [subjectId, setSubjectId] = useState(slot?.subjectId ?? subjects[0]?.id ?? "");
  const [weekday, setWeekday] = useState<Weekday>(slot?.weekday ?? preset?.weekday ?? 0);
  const [start, setStart] = useState(slot?.start ?? preset?.start ?? "08:30");
  const [end, setEnd] = useState(slot?.end ?? "");
  const [room, setRoom] = useState(slot?.room ?? "");
  const close = () => onOpenChange(false);
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={slot ? "Editar aula" : "Nova aula"}>
      {subjects.length === 0 ? (
        <p style={{ color: "var(--ink-2)" }}>Cria primeiro uma disciplina.</p>
      ) : (
        <form
          style={formStyle}
          onSubmit={(e) => {
            e.preventDefault();
            if (!subjectId || !start || !end) return toast.error("Preenche disciplina, início e fim");
            if (timeToMinutes(end) <= timeToMinutes(start)) return toast.error("O fim tem de ser depois do início");
            const data = { subjectId, weekday, start, end, room: room.trim() || undefined };
            if (slot) actions().update("classSlots", slot.id, data);
            else actions().add("classSlots", data);
            close();
          }}
        >
          <Field label="Disciplina">
            <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Dia" group>
            <Chips
              value={String(weekday)}
              onChange={(v) => setWeekday(Number(v) as Weekday)}
              options={WEEKDAYS.slice(0, 5).map((l, i) => ({ value: String(i), label: l }))}
            />
          </Field>
          <div style={row2}>
            <Field label="Início">
              <input className="input" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
            </Field>
            <Field label="Fim">
              <input className="input" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
            </Field>
          </div>
          <Field label="Sala">
            <input className="input" value={room} onChange={(e) => setRoom(e.target.value)} placeholder="2.14" />
          </Field>
          <FormActions
            onCancel={close}
            submitLabel={slot ? "Guardar" : "Criar aula"}
            onDelete={slot ? () => (actions().remove("classSlots", slot.id), close()) : undefined}
          />
        </form>
      )}
    </FormDialog>
  );
}
