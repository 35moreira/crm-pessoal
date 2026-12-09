"use client";

import { Dot } from "@/components/kit";
import { minutesToTime, timeToMinutes } from "@/lib/dates";
import type { CalItem } from "@/lib/calendar";
import type { DateKey } from "@/lib/types";

const DAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const PX = 1; // px por minuto
// duração por omissão de quem não tem hora de fim
const SPAN: Record<CalItem["kind"], number> = { aula: 60, evento: 60, tarefa: 30, fatura: 30 };

type Placed = { item: CalItem; start: number; end: number; lane: number; lanes: number };

const startOf = (i: CalItem) => timeToMinutes(i.time!);
const endOf = (i: CalItem) => (i.endTime ? timeToMinutes(i.endTime) : startOf(i) + SPAN[i.kind]);

// lado a lado quando se sobrepõem
function layout(items: CalItem[]): Placed[] {
  const sorted = [...items].sort((a, b) => startOf(a) - startOf(b) || endOf(b) - endOf(a));
  const out: Placed[] = [];
  let group: Placed[] = [];
  let groupEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...group.map((p) => p.lane + 1));
    group.forEach((p) => (p.lanes = lanes));
    out.push(...group);
    group = [];
  };
  for (const item of sorted) {
    const start = startOf(item);
    const end = Math.max(endOf(item), start + 20);
    if (start >= groupEnd) flush();
    let lane = 0;
    while (group.some((p) => p.lane === lane && p.end > start)) lane++;
    group.push({ item, start, end, lane, lanes: 1 });
    groupEnd = Math.max(groupEnd, end);
  }
  flush();
  return out;
}

export function WeekGrid({
  days,
  today,
  nowMin,
  byDay,
  onOpen,
  onNew,
}: {
  days: DateKey[];
  today: DateKey;
  nowMin: number;
  byDay: (d: DateKey) => CalItem[];
  onOpen: (i: CalItem) => void;
  onNew: (d: DateKey, time?: string) => void;
}) {
  const all = days.flatMap(byDay);
  const timed = all.filter((i) => i.time);
  // 08:00–20:00, a crescer para caber tudo o que houver na semana
  const START = Math.min(8 * 60, ...timed.map((i) => Math.floor(startOf(i) / 60) * 60));
  const END = Math.max(20 * 60, ...timed.map((i) => Math.ceil(endOf(i) / 60) * 60));
  const hours = Array.from({ length: (END - START) / 60 + 1 }, (_, i) => START + i * 60);
  const hasAllDay = all.some((i) => !i.time);
  const cols = "48px repeat(7, minmax(0, 1fr))";

  return (
    <div className="wide">
      <div style={{ display: "grid", gridTemplateColumns: cols, gap: 8, marginBottom: 8 }}>
        <div />
        {days.map((d, i) => (
          <div key={d} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: d === today ? "var(--ink)" : "var(--ink-3)" }}>
            {DAYS[i]}
            <span
              style={{
                width: 24,
                height: 24,
                display: "grid",
                placeItems: "center",
                borderRadius: 999,
                background: d === today ? "var(--ink)" : undefined,
                color: d === today ? "var(--on-ink)" : "var(--ink-2)",
              }}
            >
              {Number(d.slice(8))}
            </span>
          </div>
        ))}
      </div>

      {hasAllDay && (
        <div style={{ display: "grid", gridTemplateColumns: cols, gap: 8, marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: "var(--ink-faint)", paddingTop: 4 }}>dia</span>
          {days.map((d) => (
            <div key={d} style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
              {byDay(d)
                .filter((i) => !i.time)
                .map((i) => (
                  <button
                    key={`${i.kind}-${i.id}`}
                    type="button"
                    className="cal-item"
                    title={i.title}
                    onClick={() => onOpen(i)}
                    style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, lineHeight: "18px", borderRadius: 6, padding: "2px 6px", textAlign: "left", opacity: i.done ? 0.5 : 1 }}
                  >
                    <Dot tone={i.kind === "fatura" ? "red" : "muted"} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: i.done ? "line-through" : undefined }}>{i.title}</span>
                  </button>
                ))}
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: cols, gap: 8 }}>
        <div style={{ position: "relative", height: (END - START) * PX }}>
          {hours.map((h) => (
            <span key={h} style={{ position: "absolute", top: (h - START) * PX - 8, fontSize: 12, color: "var(--ink-faint)" }}>
              {minutesToTime(h)}
            </span>
          ))}
        </div>
        {days.map((d) => (
          <div
            key={d}
            role="button"
            tabIndex={-1}
            aria-label={`Novo evento ${d}`}
            onClick={(e) => {
              const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
              const min = Math.min(END - 30, START + Math.floor(y / PX / 30) * 30);
              onNew(d, minutesToTime(min));
            }}
            style={{
              position: "relative",
              height: (END - START) * PX,
              borderRadius: 12,
              background: d === today ? "var(--raised)" : "transparent",
              backgroundImage: "repeating-linear-gradient(to bottom, var(--line) 0 1px, transparent 1px 60px)",
              cursor: "copy",
            }}
          >
            {d === today && nowMin >= START && nowMin <= END && (
              <div style={{ position: "absolute", left: 0, right: 0, top: (nowMin - START) * PX, height: 2, background: "var(--red)", zIndex: 2 }} />
            )}
            {layout(byDay(d).filter((i) => i.time)).map(({ item: i, start, end, lane, lanes }) => {
              const pastel = i.kind === "aula" && i.color;
              const short = end - start < 45;
              return (
                <button
                  key={`${i.kind}-${i.id}`}
                  type="button"
                  title={i.title}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(i);
                  }}
                  style={{
                    position: "absolute",
                    top: (start - START) * PX,
                    height: (end - start) * PX - 4,
                    left: `calc(${(lane / lanes) * 100}% + 4px)`,
                    width: `calc(${100 / lanes}% - 8px)`,
                    borderRadius: 10,
                    padding: short ? "2px 8px" : "8px 10px",
                    textAlign: "left",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: short ? "row" : "column",
                    gap: short ? 6 : 0,
                    cursor: "pointer",
                    opacity: i.done ? 0.5 : 1,
                    background: pastel ? i.color : i.kind === "evento" ? "var(--yellow-soft)" : "var(--surface)",
                    color: pastel ? "var(--on-pastel)" : "var(--ink)",
                    boxShadow: i.kind === "evento" ? "inset 3px 0 0 var(--yellow)" : pastel ? undefined : "inset 0 0 0 1px var(--line)",
                  }}
                >
                  <span style={{ fontWeight: 500, fontSize: 13, lineHeight: "16px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: short ? "nowrap" : undefined, textDecoration: i.done ? "line-through" : undefined }}>
                    {i.title}
                  </span>
                  <span style={{ fontSize: 12, lineHeight: "16px", whiteSpace: "nowrap", color: pastel ? "rgba(34,37,39,.68)" : "var(--ink-3)" }}>
                    {i.time}
                    {i.endTime ? ` – ${i.endTime}` : ""}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
