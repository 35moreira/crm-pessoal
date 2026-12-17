"use client";

import { useEffect, type ReactNode } from "react";
import { INVENTED } from "@/lib/sample-data";
import { isOldSample, myEvents, mySchedule, myTreinos, shortFor } from "@/lib/my-schedule";
import { appStore, useApp } from "@/store";

export function HydrationGate({ children }: { children: ReactNode }) {
  const ready = useApp((s) => s.hasHydrated);
  const failed = useApp((s) => s.hydrateError);
  useEffect(() => {
    if (!appStore.getState().hasHydrated) void appStore.persist.rehydrate();
  }, []);
  // dados do exemplo antigo: troca as disciplinas inventadas (e os prazos delas) pelo horário real
  useEffect(() => {
    if (!ready) return;
    const s = appStore.getState();
    if (!isOldSample(s.subjects)) return;
    const old = new Set(s.subjects.map((x) => x.id));
    for (const t of s.tasks) if (t.subjectId && old.has(t.subjectId)) s.remove("tasks", t.id);
    s.importSchedule(mySchedule());
  }, [ready]);
  // tira uma vez tudo o que o exemplo antigo inventou; o horário, os exames e a condução ficam
  useEffect(() => {
    if (!ready || localStorage.getItem("mc:sem-exemplos")) return;
    const s = appStore.getState();
    for (const t of s.tasks) if (INVENTED.tasks.includes(t.title)) s.remove("tasks", t.id);
    for (const e of s.events) if (INVENTED.events.includes(e.title)) s.remove("events", e.id);
    for (const i of s.invoices) if (INVENTED.invoices.includes(i.description)) s.removeInvoice(i.id);
    for (const t of s.transactions) if (t.note && INVENTED.transactions.includes(t.note)) s.remove("transactions", t.id);
    for (const h of s.habits) if (INVENTED.habits.includes(h.name)) s.removeHabit(h.id);
    for (const g of s.goals) if (INVENTED.goals.includes(g.title)) s.remove("goals", g.id);
    for (const n of s.notes) if (INVENTED.notes.includes(n.title)) s.removeNote(n.id);
    localStorage.setItem("mc:sem-exemplos", "1");
  }, [ready]);
  // atalhos da OSSIS que já se conhecem; os outros sites de clientes juntas tu
  useEffect(() => {
    if (!ready || localStorage.getItem("mc:links-ossis")) return;
    const s = appStore.getState();
    if (!s.links.length) {
      s.add("links", { title: "ossis.pt", url: "https://ossis.pt", group: "portefolio" });
      s.add("links", { title: "Painel de leads", url: "http://localhost:3001", group: "dashboard" });
      s.add("links", { title: "Natacha Costa", url: "https://www.natachacosta.pt", group: "clientes" });
    }
    localStorage.setItem("mc:links-ossis", "1");
  }, [ready]);
  // atalho pedido depois: entra uma vez, mesmo que já haja outros
  useEffect(() => {
    if (!ready || localStorage.getItem("mc:link-darf")) return;
    const s = appStore.getState();
    if (!s.links.some((l) => l.url.includes("darfsdc.org"))) s.add("links", { title: "DARF", url: "https://darfsdc.org/", group: "clientes" });
    localStorage.setItem("mc:link-darf", "1");
  }, [ready]);
  // horário importado antes das siglas: junta a sigla a cada UC
  useEffect(() => {
    if (!ready) return;
    const s = appStore.getState();
    for (const x of s.subjects) {
      const short = !x.short && shortFor(x.name);
      if (short) s.update("subjects", x.id, { short });
    }
  }, [ready]);
  // aulas de condução: juntam-se uma vez; se apagares alguma, não volta
  // shortcut: a marca vive no localStorage (fora do backup); trocar por uma lista de patches no store se houver mais
  useEffect(() => {
    if (!ready || localStorage.getItem("mc:conducao-dez26")) return;
    const s = appStore.getState();
    const have = new Set(s.events.map((e) => `${e.title}|${e.date}|${e.time}`));
    for (const e of myEvents()) if (!have.has(`${e.title}|${e.date}|${e.time}`)) s.add("events", { title: e.title, date: e.date, time: e.time });
    localStorage.setItem("mc:conducao-dez26", "1");
  }, [ready]);
  // rotina de treino (corrida, push, pull, pernas…): junta-se uma vez; se apagares algum, não volta
  useEffect(() => {
    if (!ready || localStorage.getItem("mc:treino-rotina-v2")) return;
    const s = appStore.getState();
    const have = new Set(s.events.map((e) => `${e.title}|${e.date}|${e.time}`));
    for (const e of myTreinos()) if (!have.has(`${e.title}|${e.date}|${e.time}`)) s.add("events", { title: e.title, date: e.date, time: e.time, endTime: e.endTime });
    localStorage.setItem("mc:treino-rotina-v2", "1");
  }, [ready]);
  if (failed)
    return (
      <div className="head" style={{ flexDirection: "column", alignItems: "flex-start", gap: 12 }}>
        <p>Não consegui ler os teus dados. Nada foi apagado.</p>
        <button type="button" className="btn btn-ghost" onClick={() => void appStore.persist.rehydrate()}>
          Tentar de novo
        </button>
      </div>
    );
  if (!ready) return <div className="head" style={{ color: "var(--ink-3)" }}>A carregar…</div>;
  return <>{children}</>;
}
