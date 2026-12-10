"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Btn, Card, CardHeader, Dot, IconButton, PageHead, Seg, type DotTone } from "@/components/kit";
import { EventDialog } from "@/features/calendar/event-dialog";
import { QuickAgenda } from "@/features/calendar/quick-agenda";
import { WeekGrid } from "@/features/calendar/week-grid";
import { addDays, fromDateKey, minutesToTime, startOfWeekKey, timeToMinutes, toDateKey } from "@/lib/dates";
import { calendarItems, type CalItem } from "@/lib/calendar";
import { useNow } from "@/lib/use-now";
import type { AppData, CalEvent } from "@/lib/types";
import { actions, useApp } from "@/store";

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const TONE: Record<CalItem["kind"], DotTone> = { aula: "blue", tarefa: "muted", fatura: "red", evento: "yellow" };
const HREF: Record<CalItem["kind"], string> = { aula: "/escola", tarefa: "/tarefas", fatura: "/financas", evento: "" };

function useData(): AppData {
  return {
    subjects: useApp((s) => s.subjects),
    classSlots: useApp((s) => s.classSlots),
    tasks: useApp((s) => s.tasks),
    invoices: useApp((s) => s.invoices),
    events: useApp((s) => s.events),
    transactions: [],
    links: [],
    habits: [],
    habitLogs: [],
    goals: [],
    notes: [],
    categories: [],
  };
}

export default function CalendarioPage() {
  const router = useRouter();
  const data = useData();
  const now = useNow();
  const today = toDateKey(now);
  const [view, setView] = useState<"mes" | "semana">("semana");
  const [anchor, setAnchor] = useState(today);
  const [dlg, setDlg] = useState<{ event?: CalEvent; date?: string; at?: string } | null>(null);

  const a = fromDateKey(anchor);
  const monthStart = toDateKey(new Date(a.getFullYear(), a.getMonth(), 1));
  const from = view === "mes" ? startOfWeekKey(monthStart) : startOfWeekKey(anchor);
  const count = view === "mes" ? 42 : 7;
  const days = Array.from({ length: count }, (_, i) => addDays(from, i));
  const items = calendarItems(data, days[0], days[count - 1]);
  const byDay = (d: string) => items.filter((i) => i.date === d);
  const move = (n: number) => {
    if (view === "semana") return setAnchor(addDays(anchor, 7 * n));
    setAnchor(toDateKey(new Date(a.getFullYear(), a.getMonth() + n, 1)));
  };
  const open = (i: CalItem) => {
    if (i.kind === "evento") setDlg({ event: data.events.find((e) => e.id === i.id) });
    else router.push(HREF[i.kind]);
  };
  const title = view === "mes" ? `${MONTHS[a.getMonth()]} ${a.getFullYear()}` : `semana de ${Number(days[0].slice(8))} ${MONTHS[Number(days[0].slice(5, 7)) - 1].slice(0, 3)}`;

  const Item = ({ i }: { i: CalItem }) => (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        open(i);
      }}
      title={i.title}
      style={{ display: "flex", alignItems: "center", gap: 6, width: "100%", textAlign: "left", fontSize: 12, lineHeight: "18px", borderRadius: 6, padding: "1px 4px", opacity: i.done ? 0.5 : 1 }}
      className="cal-item"
    >
      <Dot tone={TONE[i.kind]} />
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: i.done ? "line-through" : undefined }}>
        {i.time && <span style={{ color: "var(--ink-3)" }}>{i.time} </span>}
        {i.title}
      </span>
    </button>
  );

  return (
    <>
      <PageHead
        title="Calendário"
        soft={title}
        right={
          <>
            <Seg
              value={view}
              onChange={setView}
              options={[
                { value: "mes", label: "Mês" },
                { value: "semana", label: "Semana" },
              ]}
            />
            <IconButton icon={ChevronLeft} label="Anterior" onClick={() => move(-1)} />
            <Btn onClick={() => setAnchor(today)}>Hoje</Btn>
            <IconButton icon={ChevronRight} label="Seguinte" onClick={() => move(1)} />
            <Btn variant="primary" onClick={() => setDlg({ date: today })}>
              <Plus className="size-4" strokeWidth={1.5} /> Evento
            </Btn>
          </>
        }
      />
      <div className="mc-grid">
        <Card span={12}>
          <CardHeader title="Agendar" meta="escreve tudo, um evento por linha" />
          <QuickAgenda />
        </Card>
        <Card span={12}>
          <div style={{ display: "flex", gap: 16, marginBottom: 12, fontSize: 12, color: "var(--ink-3)" }}>
            {(Object.keys(TONE) as CalItem["kind"][]).map((k) => (
              <span key={k} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Dot tone={TONE[k]} />
                {{ aula: "Aulas", tarefa: "Tarefas", fatura: "Faturas", evento: "Eventos" }[k]}
              </span>
            ))}
          </div>
          {view === "semana" ? (
            <WeekGrid
              days={days}
              today={today}
              nowMin={now.getHours() * 60 + now.getMinutes()}
              byDay={byDay}
              onOpen={open}
              onNew={(date, at) => setDlg({ date, at })}
              onMove={(i, date, time) => {
                if (i.kind === "evento") {
                  // o fim acompanha o início, a duração mantém-se
                  const endTime = i.endTime && i.time ? minutesToTime(Math.min(timeToMinutes(time) + timeToMinutes(i.endTime) - timeToMinutes(i.time), 23 * 60 + 59)) : undefined;
                  actions().update("events", i.id, { date, time, endTime });
                }
                else if (i.kind === "tarefa") actions().update("tasks", i.id, { due: date, dueTime: time });
              }}
              onResize={(i, endTime) => i.kind === "evento" && actions().update("events", i.id, { endTime })}
            />
          ) : (
          <div className="wide" style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 }}>
            {DAYS.map((d) => (
              <div key={d} style={{ fontSize: 12, color: "var(--ink-3)", padding: "0 8px 8px" }}>
                {d}
              </div>
            ))}
            {days.map((d) => {
              const list = byDay(d);
              const max = view === "mes" ? 3 : 99;
              const outside = view === "mes" && d.slice(0, 7) !== monthStart.slice(0, 7);
              return (
                <div
                  key={d}
                  role="button"
                  tabIndex={0}
                  aria-label={`Novo evento ${d}`}
                  onClick={() => setDlg({ date: d })}
                  onKeyDown={(e) => e.key === "Enter" && setDlg({ date: d })}
                  style={{
                    minHeight: view === "mes" ? 112 : 420,
                    borderRadius: 12,
                    padding: 8,
                    background: d === today ? "var(--raised)" : "transparent",
                    boxShadow: "inset 0 0 0 1px var(--line)",
                    opacity: outside ? 0.45 : 1,
                    cursor: "copy",
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                  }}
                >
                  <span
                    style={{
                      alignSelf: "flex-start",
                      fontSize: 13,
                      width: 24,
                      height: 24,
                      display: "grid",
                      placeItems: "center",
                      borderRadius: 999,
                      marginBottom: 4,
                      background: d === today ? "var(--ink)" : undefined,
                      color: d === today ? "var(--on-ink)" : "var(--ink-2)",
                    }}
                  >
                    {Number(d.slice(8))}
                  </span>
                  {list.slice(0, max).map((i) => (
                    <Item key={`${i.kind}-${i.id}-${d}`} i={i} />
                  ))}
                  {list.length > max && (
                    <button
                      type="button"
                      style={{ fontSize: 12, color: "var(--ink-3)", textAlign: "left", padding: "0 4px" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setView("semana");
                        setAnchor(d);
                      }}
                    >
                      +{list.length - max}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          )}
        </Card>
      </div>
      {dlg && <EventDialog open onOpenChange={(o) => !o && setDlg(null)} event={dlg.event} date={dlg.date} at={dlg.at} />}
    </>
  );
}
