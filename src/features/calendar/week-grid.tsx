"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Dot } from "@/components/kit";
import { minutesToTime, timeToMinutes } from "@/lib/dates";
import type { CalItem } from "@/lib/calendar";
import type { DateKey } from "@/lib/types";

const DAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const PX = 1; // px por minuto
// duração por omissão de quem não tem hora de fim
const SPAN: Record<CalItem["kind"], number> = { aula: 60, evento: 60, tarefa: 30, fatura: 30 };

const SNAP = 15; // arrastar encaixa de 15 em 15 minutos
const movable = (i: CalItem) => i.kind === "evento" || i.kind === "tarefa"; // aulas vêm do horário semanal: não se arrastam

// move: muda dia e hora; resize: puxa o fundo e muda só a hora de fim
type Drag = { mode: "move" | "resize"; item: CalItem; x: number; y: number; grab: number; len: number; moved: boolean; day: number; min: number; copy: boolean };

type Placed = { item: CalItem; start: number; end: number; lane: number; lanes: number; depth: number };

const SIBLING = 45; // começam a menos de 45 min um do outro: lado a lado
const INDENT = 16; // px por nível, quando um começa a meio de outro

const startOf = (i: CalItem) => timeToMinutes(i.time!);
const endOf = (i: CalItem) => (i.endTime ? timeToMinutes(i.endTime) : startOf(i) + SPAN[i.kind]);

/**
 * Como no Google Calendar: o que começa à mesma hora (±45 min) fica lado a lado;
 * o que começa a meio de outro fica por cima, recuado, e o de baixo mantém a largura toda.
 */
function layout(items: CalItem[]): Placed[] {
  const sorted = [...items].sort((a, b) => startOf(a) - startOf(b) || endOf(b) - endOf(a));
  const groups: { start: number; depth: number; members: Placed[] }[] = [];
  for (const item of sorted) {
    const start = startOf(item);
    const end = Math.max(endOf(item), start + 20);
    let g = groups.at(-1);
    if (!g || start - g.start >= SIBLING || !g.members.some((m) => m.end > start)) {
      const running = groups.filter((gr) => gr.members.some((m) => m.end > start));
      g = { start, depth: running.length ? Math.max(...running.map((r) => r.depth)) + 1 : 0, members: [] };
      groups.push(g);
    }
    let lane = 0;
    while (g.members.some((p) => p.lane === lane && p.end > start)) lane++;
    g.members.push({ item, start, end, lane, lanes: 1, depth: g.depth });
  }
  return groups.flatMap((g) => {
    const lanes = Math.max(...g.members.map((m) => m.lane + 1));
    return g.members.map((m) => ({ ...m, lanes }));
  });
}

export function WeekGrid({
  days,
  today,
  nowMin,
  byDay,
  onOpen,
  onNew,
  onMove,
  onCopy,
  onResize,
}: {
  days: DateKey[];
  today: DateKey;
  nowMin: number;
  byDay: (d: DateKey) => CalItem[];
  onOpen: (i: CalItem) => void;
  onNew: (d: DateKey, time?: string) => void;
  onMove?: (i: CalItem, date: DateKey, time: string) => void;
  /** Alt (⌥) a arrastar: deixa o original e cria uma cópia no sítio onde largas. */
  onCopy?: (i: CalItem, date: DateKey, time: string) => void;
  onResize?: (i: CalItem, endTime: string) => void;
}) {
  const cols$ = useRef<(HTMLDivElement | null)[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragged = useRef(false); // o clique que fecha um arrasto não abre o evento
  const all = days.flatMap(byDay);
  const timed = all.filter((i) => i.time);
  // 08:00–20:00, a crescer para caber tudo o que houver na semana
  const START = Math.min(8 * 60, ...timed.map((i) => Math.floor(startOf(i) / 60) * 60));
  const END = Math.max(20 * 60, ...timed.map((i) => Math.ceil(endOf(i) / 60) * 60));
  const hours = Array.from({ length: (END - START) / 60 + 1 }, (_, i) => START + i * 60);
  const hasAllDay = all.some((i) => !i.time);
  const cols = "48px repeat(7, minmax(0, 1fr))";

  const startDrag = (e: ReactPointerEvent<HTMLButtonElement>, i: CalItem, day: number, start: number, end: number) => {
    if (!onMove || !movable(i) || e.pointerType === "touch" || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const grab = (e.clientY - e.currentTarget.getBoundingClientRect().top) / PX;
    setDrag({ mode: "move", item: i, x: e.clientX, y: e.clientY, grab, len: end - start, moved: false, day, min: start, copy: false });
  };
  const startResize = (e: ReactPointerEvent<HTMLSpanElement>, i: CalItem, day: number, start: number, end: number) => {
    e.stopPropagation(); // não começa também a mover
    if (!onResize || e.pointerType === "touch" || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ mode: "resize", item: i, x: e.clientX, y: e.clientY, grab: 0, len: end - start, moved: false, day, min: start, copy: false });
  };
  const moveDrag = (e: ReactPointerEvent) => {
    if (!drag) return;
    const moved = drag.moved || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4;
    if (!moved) return;
    if (drag.mode === "resize") {
      const top = cols$.current[drag.day]!.getBoundingClientRect().top;
      const end = Math.round((START + (e.clientY - top) / PX) / SNAP) * SNAP;
      const len = Math.max(SNAP, Math.min(24 * 60 - 1, end) - drag.min);
      if (moved !== drag.moved || len !== drag.len) setDrag({ ...drag, moved, len });
      return;
    }
    // coluna debaixo do rato (ou a mais próxima, se estiver entre colunas)
    let day = drag.day;
    let best = Infinity;
    cols$.current.forEach((el, idx) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dist = e.clientX < r.left ? r.left - e.clientX : e.clientX > r.right ? e.clientX - r.right : 0;
      if (dist < best) {
        best = dist;
        day = idx;
      }
    });
    const top = cols$.current[day]!.getBoundingClientRect().top;
    const raw = START + (e.clientY - top) / PX - drag.grab;
    const min = Math.max(START, Math.min(END - SNAP, Math.round(raw / SNAP) * SNAP));
    const copy = e.altKey && !!onCopy && drag.item.kind === "evento";
    if (moved !== drag.moved || day !== drag.day || min !== drag.min || copy !== drag.copy) setDrag({ ...drag, moved, day, min, copy });
  };
  const endDrag = () => {
    if (!drag) return;
    if (drag.moved) {
      // o clique que o browser dispara logo a seguir ao largar não abre o evento; se não disparar, o sinal apaga-se sozinho
      dragged.current = true;
      setTimeout(() => (dragged.current = false), 0);
      if (drag.mode === "resize") {
        const endTime = minutesToTime(drag.min + drag.len);
        if (endTime !== drag.item.endTime) onResize!(drag.item, endTime);
      } else {
        const time = minutesToTime(drag.min);
        if (drag.copy) onCopy!(drag.item, days[drag.day], time);
        else if (days[drag.day] !== drag.item.date || time !== drag.item.time) onMove!(drag.item, days[drag.day], time);
      }
    }
    setDrag(null);
  };
  const isDragged = (i: CalItem) => !!drag?.moved && !drag.copy && drag.item.kind === i.kind && drag.item.id === i.id;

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
        {days.map((d, di) => (
          <div
            key={d}
            ref={(el) => {
              cols$.current[di] = el;
            }}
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
              backgroundColor: d === today ? "var(--raised)" : "transparent",
              ["--col-bg" as string]: d === today ? "var(--raised)" : "var(--surface)",
              backgroundImage: "repeating-linear-gradient(to bottom, var(--line) 0 1px, transparent 1px 60px)",
              cursor: "copy",
            }}
          >
            {d === today && nowMin >= START && nowMin <= END && (
              <div style={{ position: "absolute", left: 0, right: 0, top: (nowMin - START) * PX, height: 2, background: "var(--red)", zIndex: 2 }} />
            )}
            {layout(byDay(d).filter((i) => i.time)).map(({ item: i, start, end, lane, lanes, depth }) => {
              const pastel = i.kind === "aula" && i.color;
              const short = end - start < 45;
              // largura útil da coluna depois do recuo; 4px entre blocos lado a lado
              const indent = depth * INDENT;
              const lane$ = `((100% - ${8 + indent + (lanes - 1) * 4}px) / ${lanes})`;
              // linhas que o título pode ocupar sem tapar a hora
              const titleLines = Math.max(1, Math.min(2, Math.floor(((end - start) * PX - 4 - 16 - 16) / 16)));
              const ring = depth > 0 ? "0 0 0 2px var(--col-bg)" : "";
              return (
                <button
                  key={`${i.kind}-${i.id}`}
                  type="button"
                  title={i.title}
                  onPointerDown={(e) => startDrag(e, i, di, start, end)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={() => setDrag(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (dragged.current) {
                      dragged.current = false;
                      return;
                    }
                    onOpen(i);
                  }}
                  style={{
                    position: "absolute",
                    top: (start - START) * PX,
                    height: (end - start) * PX - 4,
                    left: `calc(${4 + indent + lane * 4}px + ${lane} * ${lane$})`,
                    width: `calc(${lane$})`,
                    zIndex: depth + 1,
                    borderRadius: 10,
                    padding: short ? "2px 8px" : "8px 10px",
                    textAlign: "left",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: short ? "row" : "column",
                    gap: short ? 6 : 0,
                    cursor: onMove && movable(i) ? (isDragged(i) ? "grabbing" : "grab") : "pointer",
                    opacity: isDragged(i) ? 0.35 : i.done ? 0.5 : 1,
                    background: pastel ? i.color : i.kind === "evento" ? "var(--yellow-soft)" : "var(--surface)",
                    color: pastel ? "var(--on-pastel)" : "var(--ink)",
                    boxShadow:
                      [i.kind === "evento" ? "inset 3px 0 0 var(--yellow)" : pastel ? "" : "inset 0 0 0 1px var(--line)", ring].filter(Boolean).join(", ") || undefined,
                  }}
                >
                  <span
                    style={{
                      fontWeight: 500,
                      fontSize: 13,
                      lineHeight: "16px",
                      overflow: "hidden",
                      flexShrink: 0,
                      minWidth: 0,
                      textDecoration: i.done ? "line-through" : undefined,
                      ...(short || titleLines === 1
                        ? { whiteSpace: "nowrap", textOverflow: "ellipsis" }
                        : { display: "-webkit-box", WebkitLineClamp: titleLines, WebkitBoxOrient: "vertical" as const }),
                    }}
                  >
                    {i.title}
                  </span>
                  <span style={{ fontSize: 12, lineHeight: "16px", whiteSpace: "nowrap", color: pastel ? "rgba(34,37,39,.68)" : "var(--ink-3)" }}>
                    {i.time}
                    {i.endTime ? ` – ${i.endTime}` : ""}
                  </span>
                  {onResize && i.kind === "evento" && (
                    <span
                      aria-hidden
                      onPointerDown={(e) => startResize(e, i, di, start, end)}
                      style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 8, cursor: "ns-resize" }}
                    />
                  )}
                </button>
              );
            })}
            {drag?.moved && drag.day === di && (
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  top: (drag.min - START) * PX,
                  height: drag.len * PX - 4,
                  left: 4,
                  right: 4,
                  borderRadius: 10,
                  padding: drag.len < 45 ? "2px 8px" : "8px 10px",
                  display: "flex",
                  flexDirection: drag.len < 45 ? "row" : "column",
                  gap: drag.len < 45 ? 6 : 0,
                  overflow: "hidden",
                  pointerEvents: "none",
                  zIndex: 50,
                  background: drag.item.kind === "evento" ? "var(--yellow-soft)" : "var(--surface)",
                  color: "var(--ink)",
                  boxShadow: `${drag.item.kind === "evento" ? "inset 3px 0 0 var(--yellow), " : ""}inset 0 0 0 1px var(--line-strong), 0 8px 24px rgba(0,0,0,.16)`,
                }}
              >
                <span style={{ fontWeight: 500, fontSize: 13, lineHeight: "16px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{drag.item.title}</span>
                <span style={{ fontSize: 12, lineHeight: "16px", whiteSpace: "nowrap", color: "var(--ink-2)", fontVariantNumeric: "tabular-nums" }}>
                  {drag.mode === "resize" ? `${minutesToTime(drag.min)} – ${minutesToTime(drag.min + drag.len)}` : `${drag.copy ? "Cópia · " : ""}${DAYS[di]} ${minutesToTime(drag.min)}`}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
