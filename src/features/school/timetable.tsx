"use client";

import { useState } from "react";
import { addDays, fromDateKey, minutesToTime, timeToMinutes, toDateKey } from "@/lib/dates";
import { slotOn } from "@/lib/school";
import type { CalEvent, ClassSlot, DateKey, Weekday } from "@/lib/types";
import { useApp } from "@/store";
import { Seg } from "@/components/kit";
import { SlotDialog, WEEKDAYS } from "./forms";
import { EventDialog } from "@/features/calendar/event-dialog";

const START = 8 * 60;
const EVENT_MIN = 60; // os eventos não têm hora de fim
const PX = 1; // px por minuto

// uma semana concreta, de segunda a sábado: as aulas com data só aparecem na sua semana
export function Timetable({ now, weekStart }: { now: Date; weekStart: DateKey }) {
  const slots = useApp((s) => s.classSlots);
  const subjects = useApp((s) => s.subjects);
  const allEvents = useApp((s) => s.events);
  const [evDlg, setEvDlg] = useState<CalEvent | null>(null);
  const [dlg, setDlg] = useState<{ slot?: ClassSlot; preset?: { weekday: Weekday; start: string } } | null>(null);
  const todayKey = toDateKey(now);
  const days = Array.from({ length: 6 }, (_, i) => addDays(weekStart, i));
  // no telemóvel mostra um dia de cada vez (o resto esconde-se por CSS)
  const [sel, setSel] = useState(() => Math.max(0, days.indexOf(todayKey)));
  // eventos com hora desta semana (ex.: aula de condução), só para ver; editam-se no calendário
  const events = allEvents.filter((e) => e.time && days.includes(e.date) && timeToMinutes(e.time) >= START);
  const END = Math.max(19 * 60, ...events.map((e) => Math.ceil((timeToMinutes(e.time!) + EVENT_MIN) / 60) * 60));
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const hours = Array.from({ length: (END - START) / 60 + 1 }, (_, i) => START + i * 60);

  return (
    <div>
      <div className="tt-days">
        <Seg
          value={String(sel)}
          options={days.map((d, i) => ({ value: String(i), label: `${WEEKDAYS[i].slice(0, 3)} ${fromDateKey(d).getDate()}` }))}
          onChange={(v) => setSel(Number(v))}
        />
      </div>
      <div className="tt-grid" style={{ display: "grid", gridTemplateColumns: "48px repeat(6, minmax(0, 1fr))", gap: 8 }}>
        <div className="tt-head" />
        {days.map((d, i) => (
          <div key={d} className="tt-head" style={{ fontSize: 13, color: d === todayKey ? "var(--ink)" : "var(--ink-3)", fontWeight: d === todayKey ? 500 : 400, paddingBottom: 8 }}>
            {WEEKDAYS[i]} <span style={{ color: "var(--ink-faint)", fontWeight: 400 }}>{fromDateKey(d).getDate()}</span>
          </div>
        ))}
        <div style={{ position: "relative", height: (END - START) * PX }}>
          {hours.map((h) => (
            <span key={h} style={{ position: "absolute", top: (h - START) * PX - 8, fontSize: 12, color: "var(--ink-faint)" }}>
              {minutesToTime(h)}
            </span>
          ))}
        </div>
        {days.map((day, wd) => (
          <div
            key={day}
            className={wd === sel ? "tt-col on" : "tt-col"}
            role="button"
            tabIndex={-1}
            aria-label={`Nova aula ${WEEKDAYS[wd]}`}
            onClick={(e) => {
              const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
              const min = Math.min(END - 30, START + Math.floor(y / PX / 30) * 30);
              setDlg({ preset: { weekday: wd as Weekday, start: minutesToTime(min) } });
            }}
            style={{
              position: "relative",
              height: (END - START) * PX,
              borderRadius: 12,
              background: day === todayKey ? "var(--raised)" : "transparent",
              backgroundImage: "repeating-linear-gradient(to bottom, var(--line) 0 1px, transparent 1px 60px)",
              cursor: "copy",
            }}
          >
            {day === todayKey && nowMin >= START && nowMin <= END && (
              <div style={{ position: "absolute", left: 0, right: 0, top: (nowMin - START) * PX, height: 2, background: "var(--red)", zIndex: 2 }} />
            )}
            {slots
              .filter((s) => slotOn(s, day))
              .map((s) => {
                const sub = subjects.find((x) => x.id === s.subjectId);
                const top = (timeToMinutes(s.start) - START) * PX;
                const h = (timeToMinutes(s.end) - timeToMinutes(s.start)) * PX;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDlg({ slot: s });
                    }}
                    style={{
                      position: "absolute",
                      left: 4,
                      right: 4,
                      top,
                      height: h - 4,
                      borderRadius: 10,
                      background: sub?.color ?? "var(--raised)",
                      color: sub?.color ? "var(--on-pastel)" : undefined,
                      padding: "8px 10px",
                      textAlign: "left",
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ fontWeight: 500, fontSize: 13, lineHeight: "16px" }}>{sub?.name ?? "Sem disciplina"}</span>
                    <span style={{ fontSize: 12, lineHeight: "16px", color: "rgba(34,37,39,.68)" }}>
                      {s.start} – {s.end}
                      {s.room ? ` · ${s.room}` : ""}
                      {s.teacher ? ` · ${s.teacher}` : ""}
                    </span>
                  </button>
                );
              })}
            {events
              .filter((e) => e.date === day)
              .map((e) => (
                <button
                  key={e.id}
                  type="button"
                  title={e.title}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setEvDlg(e);
                  }}
                  style={{
                    position: "absolute",
                    left: 4,
                    right: 4,
                    top: (timeToMinutes(e.time!) - START) * PX,
                    height: EVENT_MIN * PX - 4,
                    borderRadius: 10,
                    background: "var(--yellow-soft)",
                    boxShadow: "inset 3px 0 0 var(--yellow)",
                    color: "var(--ink)",
                    padding: "8px 10px",
                    textAlign: "left",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    cursor: "pointer",
                  }}
                >
                  <span style={{ fontWeight: 500, fontSize: 13, lineHeight: "16px" }}>{e.title}</span>
                  <span style={{ fontSize: 12, lineHeight: "16px", color: "var(--ink-3)" }}>{e.time}</span>
                </button>
              ))}
          </div>
        ))}
      </div>
      {evDlg && <EventDialog open onOpenChange={(o) => !o && setEvDlg(null)} event={evDlg} />}
      {dlg && <SlotDialog open onOpenChange={(o) => !o && setDlg(null)} slot={dlg.slot} preset={dlg.preset} />}
    </div>
  );
}
