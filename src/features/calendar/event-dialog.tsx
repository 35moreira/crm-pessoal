"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FormDialog } from "@/components/dialogs";
import { Field, FormActions, formStyle, row2 } from "@/components/form";
import { toDateKey } from "@/lib/dates";
import type { CalEvent } from "@/lib/types";
import { actions } from "@/store";

export function EventDialog({ open, onOpenChange, event, date, at }: { open: boolean; onOpenChange: (o: boolean) => void; event?: CalEvent; date?: string; at?: string }) {
  const [title, setTitle] = useState(event?.title ?? "");
  const [d, setD] = useState(event?.date ?? date ?? toDateKey(new Date()));
  const [time, setTime] = useState(event?.time ?? at ?? "");
  const [end, setEnd] = useState(event?.endTime ?? "");
  const close = () => onOpenChange(false);
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={event ? "Editar evento" : "Novo evento"}>
      <form
        style={formStyle}
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return toast.error("Escreve o título");
          if (end && (!time || end <= time)) return toast.error("O fim tem de ser depois do início");
          const data = { title: title.trim(), date: d, time: time || undefined, endTime: (time && end) || undefined };
          if (event) actions().update("events", event.id, data);
          else actions().add("events", data);
          toast.success(event ? "Evento atualizado" : "Evento criado");
          close();
        }}
      >
        <Field label="Título">
          <input className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Jantar com a família" />
        </Field>
        <Field label="Data">
          <input className="input" type="date" value={d} onChange={(e) => setD(e.target.value)} required />
        </Field>
        <div style={row2}>
          <Field label="Início">
            <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
          <Field label="Fim">
            <input className="input" type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        {event && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ alignSelf: "flex-start" }}
            onClick={() => {
              if (!title.trim()) return toast.error("Escreve o título");
              if (end && (!time || end <= time)) return toast.error("O fim tem de ser depois do início");
              actions().add("events", { title: title.trim(), date: d, time: time || undefined, endTime: (time && end) || undefined });
              toast.success("Cópia criada; muda a data para a pôr noutro dia");
              close();
            }}
          >
            Guardar como cópia
          </button>
        )}
        <FormActions onCancel={close} submitLabel={event ? "Guardar" : "Criar evento"} onDelete={event ? () => (actions().remove("events", event.id), close()) : undefined} />
      </form>
    </FormDialog>
  );
}
