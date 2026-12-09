"use client";

import { useState } from "react";
import { minutesToTime, timeToMinutes, weekdayOf } from "@/lib/dates";
import type { ClassSlot, Weekday } from "@/lib/types";
import { useApp } from "@/store";
import { SlotDialog, WEEKDAYS } from "./forms";

const START = 8 * 60;
const END = 19 * 60;
const PX = 1; // px por minuto

export function Timetable({ now }: { now: Date }) {
  const slots = useApp((s) => s.classSlots);
  const subjects = useApp((s) => s.subjects);
  const [dlg, setDlg] = useState<{ slot?: ClassSlot; preset?: { weekday: Weekday; start: string } } | null>(null);
  const today = weekdayOf(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const hours = Array.from({ length: (END - START) / 60 + 1 }, (_, i) => START + i * 60);

  return (
    <div className="wide">
      <div style={{ display: "grid", gridTemplateColumns: "48px repeat(5, 1fr)", gap: 8 }}>
        <div />
        {WEEKDAYS.slice(0, 5).map((d, i) => (
          <div key={d} style={{ fontSize: 13, color: i === today ? "var(--ink)" : "var(--ink-3)", fontWeight: i === today ? 500 : 400, paddingBottom: 8 }}>
            {d}
          </div>
        ))}
        <div style={{ position: "relative", height: (END - START) * PX }}>
          {hours.map((h) => (
            <span key={h} style={{ position: "absolute", top: (h - START) * PX - 8, fontSize: 12, color: "var(--ink-faint)" }}>
              {minutesToTime(h)}
            </span>
          ))}
        </div>
        {[0, 1, 2, 3, 4].map((wd) => (
          <div
            key={wd}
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
              background: wd === today ? "var(--raised)" : "transparent",
              backgroundImage: "repeating-linear-gradient(to bottom, var(--line) 0 1px, transparent 1px 60px)",
              cursor: "copy",
            }}
          >
            {wd === today && nowMin >= START && nowMin <= END && (
              <div style={{ position: "absolute", left: 0, right: 0, top: (nowMin - START) * PX, height: 2, background: "var(--red)", zIndex: 2 }} />
            )}
            {slots
              .filter((s) => s.weekday === wd)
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
                    </span>
                  </button>
                );
              })}
          </div>
        ))}
      </div>
      {dlg && <SlotDialog open onOpenChange={(o) => !o && setDlg(null)} slot={dlg.slot} preset={dlg.preset} />}
    </div>
  );
}
