"use client";

import { useEffect, type ReactNode } from "react";
import { isOldSample, mySchedule } from "@/lib/my-schedule";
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
