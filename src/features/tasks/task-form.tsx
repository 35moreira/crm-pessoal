"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FormDialog } from "@/components/dialogs";
import { Chips, Field, FormActions, formStyle, row2 } from "@/components/form";
import { toDateKey } from "@/lib/dates";
import type { Area, Priority, Task, TaskKind } from "@/lib/types";
import { actions, useApp } from "@/store";

export type TaskDraft = Partial<Omit<Task, "id" | "createdAt">>;

export function TaskForm({ task, preset, onDone }: { task?: Task; preset?: TaskDraft; onDone: () => void }) {
  const subjects = useApp((s) => s.subjects);
  const init = { ...preset, ...task };
  const [title, setTitle] = useState(init.title ?? "");
  const [due, setDue] = useState(init.due ?? toDateKey(new Date()));
  const [dueTime, setDueTime] = useState(init.dueTime ?? "");
  const [priority, setPriority] = useState<Priority>(init.priority ?? "media");
  const [area, setArea] = useState<Area>(init.area ?? "pessoal");
  const [kind, setKind] = useState<TaskKind>(init.kind ?? "tarefa");
  const [subjectId, setSubjectId] = useState(init.subjectId ?? "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return toast.error("Escreve um título");
    const data = {
      title: title.trim(),
      due: due || undefined,
      dueTime: due && dueTime ? dueTime : undefined,
      priority,
      area,
      kind: area === "escola" ? kind : "tarefa",
      subjectId: area === "escola" && subjectId ? subjectId : undefined,
    } as const;
    if (task) actions().update("tasks", task.id, data);
    else actions().add("tasks", { ...data, done: false });
    toast.success(task ? "Tarefa atualizada" : "Tarefa criada");
    onDone();
  }

  return (
    <form style={formStyle} onSubmit={submit}>
      <Field label="Título">
        <input className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Responder ao cliente" />
      </Field>
      <div style={row2}>
        <Field label="Data">
          <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
        <Field label="Até às (lembrete)">
          <input className="input" type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} disabled={!due} />
        </Field>
      </div>
      <Field label="Área" group>
        <Chips
          value={area}
          onChange={setArea}
          options={[
            { value: "pessoal", label: "Pessoal" },
            { value: "clientes", label: "Clientes" },
            { value: "escola", label: "Escola" },
          ]}
        />
      </Field>
      {area === "escola" && (
        <div style={row2}>
          <Field label="Tipo" group>
            <Chips
              value={kind}
              onChange={setKind}
              options={[
                { value: "tarefa", label: "Tarefa" },
                { value: "teste", label: "Teste" },
                { value: "trabalho", label: "Trabalho" },
              ]}
            />
          </Field>
          <Field label="Disciplina">
            <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">Nenhuma</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}
      <Field label="Prioridade" group>
        <Chips
          value={priority}
          onChange={setPriority}
          options={[
            { value: "baixa", label: "Baixa" },
            { value: "media", label: "Média" },
            { value: "alta", label: "Alta" },
          ]}
        />
      </Field>
      <FormActions
        onCancel={onDone}
        submitLabel={task ? "Guardar" : "Criar tarefa"}
        onDelete={
          task
            ? () => {
                actions().remove("tasks", task.id);
                toast.success("Tarefa apagada");
                onDone();
              }
            : undefined
        }
      />
    </form>
  );
}

export function TaskDialog({
  open,
  onOpenChange,
  task,
  preset,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  task?: Task;
  preset?: TaskDraft;
}) {
  const title = task ? "Editar tarefa" : preset?.kind === "teste" ? "Novo teste" : preset?.kind === "trabalho" ? "Novo trabalho" : "Nova tarefa";
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={title}>
      {open && <TaskForm key={task?.id ?? "new"} task={task} preset={preset} onDone={() => onOpenChange(false)} />}
    </FormDialog>
  );
}
