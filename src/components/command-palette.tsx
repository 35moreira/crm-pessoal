"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, CheckSquare, FileText, Receipt, TrendingDown, TrendingUp } from "lucide-react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { EventDialog } from "@/features/calendar/event-dialog";
import { InvoiceDialog, TransactionDialog } from "@/features/finance/forms";
import { TaskDialog } from "@/features/tasks/task-form";
import { actions, useApp } from "@/store";
import { NAV } from "./app-shell";

type Create = "tarefa" | "gasto" | "rendimento" | "fatura" | "evento" | null;

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [create, setCreate] = useState<Create>(null);
  const tasks = useApp((s) => s.tasks);
  const notes = useApp((s) => s.notes);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mc:palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mc:palette", onOpen);
    };
  }, []);

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };
  const newNote = () => {
    const id = actions().add("notes", { title: "", content: [], updatedAt: new Date().toISOString() });
    router.push(`/notas?id=${id}`);
  };
  const icon = "size-4 text-[var(--ink-3)]";

  return (
    <>
      <CommandDialog open={open} onOpenChange={setOpen} title="Pesquisar" description="Criar ou ir para">
        <Command className="rounded-2xl">
          <CommandInput placeholder="Criar, ir para ou procurar" />
          <CommandList>
            <CommandEmpty>Nada encontrado</CommandEmpty>
            <CommandGroup heading="Criar">
              <CommandItem onSelect={() => run(() => setCreate("tarefa"))}>
                <CheckSquare className={icon} strokeWidth={1.5} /> Tarefa ou lembrete
              </CommandItem>
              <CommandItem onSelect={() => run(() => setCreate("gasto"))}>
                <TrendingDown className={icon} strokeWidth={1.5} /> Gasto
              </CommandItem>
              <CommandItem onSelect={() => run(() => setCreate("rendimento"))}>
                <TrendingUp className={icon} strokeWidth={1.5} /> Rendimento
              </CommandItem>
              <CommandItem onSelect={() => run(() => setCreate("fatura"))}>
                <Receipt className={icon} strokeWidth={1.5} /> Fatura
              </CommandItem>
              <CommandItem onSelect={() => run(() => setCreate("evento"))}>
                <CalendarPlus className={icon} strokeWidth={1.5} /> Evento
              </CommandItem>
              <CommandItem onSelect={() => run(newNote)}>
                <FileText className={icon} strokeWidth={1.5} /> Nota
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Ir para">
              {NAV.map((n) => (
                <CommandItem key={n.href} value={`ir ${n.label}`} onSelect={() => run(() => router.push(n.href))}>
                  {n.label}
                </CommandItem>
              ))}
            </CommandGroup>
            {notes.length > 0 && (
              <CommandGroup heading="Notas">
                {notes.map((n) => (
                  <CommandItem key={n.id} value={`nota ${n.title} ${n.id}`} onSelect={() => run(() => router.push(`/notas?id=${n.id}`))}>
                    {n.title || "Sem título"}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {tasks.some((t) => !t.done) && (
              <CommandGroup heading="Tarefas">
                {tasks
                  .filter((t) => !t.done)
                  .map((t) => (
                    <CommandItem key={t.id} value={`tarefa ${t.title} ${t.id}`} onSelect={() => run(() => router.push("/tarefas"))}>
                      {t.title}
                    </CommandItem>
                  ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>

      <TaskDialog open={create === "tarefa"} onOpenChange={(o) => !o && setCreate(null)} />
      {(create === "gasto" || create === "rendimento") && <TransactionDialog open onOpenChange={(o) => !o && setCreate(null)} type={create} />}
      {create === "fatura" && <InvoiceDialog open onOpenChange={(o) => !o && setCreate(null)} />}
      {create === "evento" && <EventDialog open onOpenChange={(o) => !o && setCreate(null)} />}
    </>
  );
}
