"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FormDialog } from "@/components/dialogs";
import { Field, FormActions, formStyle } from "@/components/form";
import type { Habit, Weekday } from "@/lib/types";
import { actions } from "@/store";

const DAYS = ["S", "T", "Q", "Q", "S", "S", "D"];
const DAY_NAMES = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];

export function HabitDialog({ open, onOpenChange, habit }: { open: boolean; onOpenChange: (o: boolean) => void; habit?: Habit }) {
  const [name, setName] = useState(habit?.name ?? "");
  const [days, setDays] = useState<Weekday[]>(habit?.weekdays ?? [0, 1, 2, 3, 4, 5, 6]);
  const close = () => onOpenChange(false);
  const toggle = (d: Weekday) => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()));
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={habit ? "Editar hábito" : "Novo hábito"}>
      <form
        style={formStyle}
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return toast.error("Escreve o nome");
          if (!days.length) return toast.error("Escolhe pelo menos um dia");
          const data = { name: name.trim(), weekdays: days };
          if (habit) actions().update("habits", habit.id, data);
          else actions().add("habits", data);
          close();
        }}
      >
        <Field label="Nome">
          <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ler 20 min" />
        </Field>
        <Field label="Dias" group>
          <div style={{ display: "flex", gap: 6 }}>
            {DAYS.map((l, i) => (
              <button
                key={i}
                type="button"
                className="chip"
                aria-label={DAY_NAMES[i]}
                aria-pressed={days.includes(i as Weekday)}
                onClick={() => toggle(i as Weekday)}
                style={{ width: 36, padding: 0 }}
              >
                {l}
              </button>
            ))}
          </div>
        </Field>
        <FormActions onCancel={close} submitLabel={habit ? "Guardar" : "Criar hábito"} onDelete={habit ? () => (actions().removeHabit(habit.id), close()) : undefined} />
      </form>
    </FormDialog>
  );
}
