"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, CalendarPlus, CheckSquare, ListPlus, FileText, Receipt, TrendingDown, TrendingUp } from "lucide-react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { FormDialog } from "@/components/dialogs";
import { EventDialog } from "@/features/calendar/event-dialog";
import { QuickAgenda } from "@/features/calendar/quick-agenda";
import { InvoiceDialog, TransactionDialog } from "@/features/finance/forms";
import { TaskDialog } from "@/features/tasks/task-form";
import { toast } from "sonner";
import { describeWhen, parseQuickEvent } from "@/lib/quick-add";
import { actions, useApp } from "@/store";
import { NAV } from "./app-shell";

type Create = "tarefa" | "gasto" | "rendimento" | "fatura" | "evento" | "agenda" | null;

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // frase como "ginásio amanhã às 18h": aparece em primeiro lugar para agendar com Enter
  const quick = useMemo(() => (open ? parseQuickEvent(query) : undefined), [open, query]);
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

  const changeOpen = (o: boolean) => {
    setOpen(o);
    if (!o) setQuery("");
  };
  const run = (fn: () => void) => {
    changeOpen(false);
    fn();
  };
  const schedule = () => {
    if (!quick) return;
    actions().add("events", quick);
    toast.success(`${quick.title} · ${describeWhen(quick)}`, {
      description: "Adicionado ao calendário",
      action: { label: "Ver", onClick: () => router.push("/calendario") },
    });
  };
  const newNote = () => {
    const id = actions().add("notes", { title: "", content: [], updatedAt: new Date().toISOString() });
    router.push(`/notas?id=${id}`);
  };
  const icon = "size-4 text-[var(--ink-3)]";

  return (
    <>
      <CommandDialog open={open} onOpenChange={changeOpen} title="Pesquisar" description="Criar ou ir para">
        <Command className="rounded-2xl">
          <CommandInput placeholder="Criar, procurar ou agendar: ginásio amanhã às 18h" value={query} onValueChange={setQuery} />
          <CommandList>
            {!quick && <CommandEmpty>Nada encontrado</CommandEmpty>}
            {quick && (
              <CommandGroup heading="Agendar" forceMount>
                <CommandItem value={`agendar ${query}`} keywords={[query]} forceMount onSelect={() => run(schedule)}>
                  <CalendarCheck className={icon} strokeWidth={1.5} />
                  <span className="truncate">{quick.title}</span>
                  <span className="ml-auto shrink-0 tabular-nums text-[var(--ink-3)]">{describeWhen(quick)}</span>
                </CommandItem>
              </CommandGroup>
            )}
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
              <CommandItem value="agendar vários eventos agenda" onSelect={() => run(() => setCreate("agenda"))}>
                <ListPlus className={icon} strokeWidth={1.5} /> Agendar vários de uma vez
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
      {create === "agenda" && (
        <FormDialog open onOpenChange={(o) => !o && setCreate(null)} title="Agendar">
          <QuickAgenda autoFocus onDone={() => setCreate(null)} />
        </FormDialog>
      )}
    </>
  );
}
