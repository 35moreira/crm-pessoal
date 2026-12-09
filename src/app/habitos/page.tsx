"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Btn, Card, CardHeader, Check, EmptyState, PageHead, StatusPill } from "@/components/kit";
import { HabitDialog } from "@/features/habits/habit-dialog";
import { addDays, startOfWeekKey, toDateKey } from "@/lib/dates";
import { isDue, streaks } from "@/lib/habits";
import type { Habit } from "@/lib/types";
import { actions, useApp } from "@/store";

const WEEKS = 5;

export default function HabitosPage() {
  const habits = useApp((s) => s.habits);
  const logs = useApp((s) => s.habitLogs);
  const [dlg, setDlg] = useState<{ habit?: Habit } | null>(null);
  const today = toDateKey(new Date());
  const start = addDays(startOfWeekKey(today), -7 * (WEEKS - 1));
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(start, i));
  const doneSet = new Set(logs.map((l) => `${l.habitId}|${l.date}`));
  const dueToday = habits.filter((h) => isDue(h, today));
  const doneToday = dueToday.filter((h) => doneSet.has(`${h.id}|${today}`)).length;

  return (
    <>
      <PageHead
        title="Hábitos"
        soft={dueToday.length ? `${doneToday} de ${dueToday.length} hoje` : undefined}
        right={
          <Btn variant="primary" onClick={() => setDlg({})}>
            <Plus className="size-4" strokeWidth={1.5} /> Novo hábito
          </Btn>
        }
      />
      <div className="mc-grid">
        <Card span={12}>
          <CardHeader title="Últimas 5 semanas" meta="clica num dia para marcar" />
          {habits.length === 0 ? (
            <EmptyState title="Ainda sem hábitos" hint="Escolhe os dias em que contam e marca-os todos os dias" action={<Btn onClick={() => setDlg({})}>Novo hábito</Btn>} />
          ) : (
            <div className="list">
              {habits.map((h) => {
                const s = streaks(h, logs, today);
                const due = isDue(h, today);
                return (
                  <div className="item habit-row" key={h.id} style={{ gap: 16 }}>
                    {due ? (
                      <Check checked={doneSet.has(`${h.id}|${today}`)} onChange={() => actions().toggleHabit(h.id, today)} label={`Marcar ${h.name} hoje`} />
                    ) : (
                      <span style={{ width: 20 }} />
                    )}
                    <button type="button" className="txt" onClick={() => setDlg({ habit: h })} style={{ textAlign: "left", minWidth: 180 }}>
                      <span className="t">{h.name}</span>
                      <span className="s">{due ? "conta hoje" : "hoje não conta"}</span>
                    </button>
                    <div className="habit-grid" style={{ display: "grid", gridTemplateColumns: `repeat(${WEEKS * 7}, 14px)`, gap: 4 }}>
                      {days.map((d) => {
                        const on = doneSet.has(`${h.id}|${d}`);
                        const applies = isDue(h, d);
                        const future = d > today;
                        return (
                          <button
                            key={d}
                            type="button"
                            disabled={future}
                            title={d}
                            aria-label={`${h.name} ${d}${on ? " feito" : ""}`}
                            onClick={() => actions().toggleHabit(h.id, d)}
                            style={{
                              width: 14,
                              height: 14,
                              borderRadius: 4,
                              background: on ? "var(--yellow)" : applies ? "var(--track)" : "transparent",
                              boxShadow: d === today ? "inset 0 0 0 1.5px var(--ink)" : applies || on ? "none" : "inset 0 0 0 1px var(--line)",
                              opacity: future ? 0.35 : 1,
                            }}
                          />
                        );
                      })}
                    </div>
                    <span className="end" style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
                      <StatusPill tone={s.current ? "done" : "neutral"}>{s.current} seguidos</StatusPill>
                      <span>melhor {s.best}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
      {dlg && <HabitDialog open onOpenChange={(o) => !o && setDlg(null)} habit={dlg.habit} />}
    </>
  );
}
