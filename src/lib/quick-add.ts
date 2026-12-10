import { addDays, fromDateKey, toDateKey, weekdayOf } from "./dates";
import type { DateKey, Time } from "./types";

/** Evento lido de uma frase como "ginásio amanhã às 18h". */
export type QuickEvent = { title: string; date: DateKey; time?: Time; endTime?: Time };

const WEEKDAYS = ["segunda", "terca", "quarta", "quinta", "sexta", "sabado", "domingo"];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

// minúsculas e sem acentos, com o mesmo comprimento do texto original (para cortar o título no sítio certo)
const fold = (s: string) =>
  s
    .split("")
    .map((c) => c.toLowerCase().normalize("NFD")[0] ?? c)
    .join("");

const pad = (n: number) => String(n).padStart(2, "0");

/** Dia válido no ano dado, ou no seguinte se essa data já passou. */
function dayIn(today: DateKey, day: number, month: number, year?: number): DateKey | undefined {
  const y = year ?? Number(today.slice(0, 4));
  const d = new Date(y, month - 1, day);
  if (d.getMonth() !== month - 1 || d.getDate() !== day) return undefined;
  const key = toDateKey(d);
  if (year === undefined && key < today) return toDateKey(new Date(y + 1, month - 1, day));
  return key;
}

type Rule = { re: RegExp; date?: (m: RegExpExecArray, today: DateKey) => DateKey | undefined };

const MONTH_NAME = `(${MONTHS.join("|")})[a-z]*`;
const DATE_RULES: Rule[] = [
  { re: /\bdepois\s+de\s+amanha\b/, date: (_, t) => addDays(t, 2) },
  { re: /\bamanha\b/, date: (_, t) => addDays(t, 1) },
  { re: /\bhoje\b/, date: (_, t) => t },
  {
    // "sexta", "na terça-feira", "no próximo sábado"
    re: new RegExp(`\\b(?:(?:na|no|nesta|neste|esta|este|ao|a|proxima|proximo)\\s+)*(${WEEKDAYS.join("|")})(?:[\\s-]feira)?\\b`),
    date: (m, t) => {
      const want = WEEKDAYS.indexOf(m[1]);
      let diff = (want - weekdayOf(fromDateKey(t)) + 7) % 7;
      if (diff === 0 && /proxim/.test(m[0])) diff = 7;
      return addDays(t, diff);
    },
  },
  {
    // "12 de janeiro", "dia 3 de fev de 2027"
    re: new RegExp(`\\b(?:(?:no|na)\\s+)?(?:dia\\s+)?(\\d{1,2})\\s+de\\s+${MONTH_NAME}(?:\\s+de\\s+(\\d{4}))?\\b`),
    date: (m, t) => dayIn(t, Number(m[1]), MONTHS.indexOf(m[2]) + 1, m[3] ? Number(m[3]) : undefined),
  },
  {
    // "12/12", "12/12/2026", "3/1/27"
    re: /\b(?:(?:no|na)\s+)?(?:dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?\b/,
    date: (m, t) => dayIn(t, Number(m[1]), Number(m[2]), m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : undefined),
  },
  {
    // "dia 12": este mês, ou o seguinte se já passou
    re: /\b(?:(?:no|na)\s+)?dia\s+(\d{1,2})\b/,
    date: (m, t) => {
      const [y, mo] = t.split("-").map(Number);
      const day = Number(m[1]);
      const here = dayIn(`${y}-01-01`, day, mo, y);
      if (here && here >= t) return here;
      const next = new Date(y, mo, 1);
      return dayIn(t, day, next.getMonth() + 1, next.getFullYear());
    },
  },
];

const PERIOD = `(?:\\s+(?:da|de)\\s+(manha|tarde|noite|madrugada))?`;
const END = `(?:\\s*(?:-|ate|as|a)\\s*(\\d{1,2})(?:h(\\d{2})?|:(\\d{2}))?\\b)?`; // fim de "das 15h às 16h" e "13:00-16:00"
const TIME_RES = [
  // "18h", "18h30", "18:30", "às 18h"
  new RegExp(`(?:\\b(?:das|pelas|pela|as|a)\\s+)?\\b(\\d{1,2})(?:h(\\d{2})?|:(\\d{2}))(?![\\d/])(?:\\s+e\\s+(meia))?${PERIOD}${END}`),
  // "às 18", "às 3 e meia da tarde"
  new RegExp(`\\b(?:das|pelas|pela|as)\\s+(\\d{1,2})(?![\\d/:h])(?:()())(?:\\s+e\\s+(meia))?${PERIOD}\\b${END}`),
];
const NAMED_TIME = /\b(?:(?:ao|a|as)\s+)?(meio[\s-]dia|meia[\s-]noite)(?:\s+e\s+(meia))?\b/;

function readTime(m: RegExpExecArray): Time | undefined {
  let h = Number(m[1]);
  const min = m[4] ? 30 : Number(m[2] ?? m[3] ?? 0);
  const period = m[5];
  if ((period === "tarde" || period === "noite") && h < 12) h += 12;
  if (period === "noite" && h === 24) h = 0;
  if (h > 23 || min > 59) return undefined;
  return `${pad(h)}:${pad(min)}`;
}

/** Hora de fim ("às 16h", "-16:00"), só se vier depois do início ("das 11h às 2" passa a 14:00). */
function readEnd(m: RegExpExecArray, start: Time): Time | undefined {
  if (m[6] === undefined) return undefined;
  const min = Number(m[7] ?? m[8] ?? 0);
  if (min > 59) return undefined;
  for (const h of [Number(m[6]), Number(m[6]) + 12]) {
    const t = `${pad(h)}:${pad(min)}`;
    if (h <= 23 && t > start) return t;
  }
  return undefined;
}

// palavras de ligação que ficam soltas nas pontas depois de tirar a data e a hora
const DANGLING = /^(?:as|a|ao|no|na|de|do|da|dia|para|pelas|pela|em|e|-|,)$/;

/**
 * Lê uma frase em português e devolve o evento, ou undefined se não houver data nem hora.
 * Sem dia, assume hoje; sem hora, fica sem hora.
 */
export function parseQuickEvent(text: string, now: Date = new Date()): QuickEvent | undefined {
  const today = toDateKey(now);
  let folded = fold(text);
  const cut: [number, number][] = [];
  const take = (m: RegExpExecArray) => {
    cut.push([m.index, m.index + m[0].length]);
    folded = folded.slice(0, m.index) + " ".repeat(m[0].length) + folded.slice(m.index + m[0].length);
  };

  let date: DateKey | undefined;
  for (const rule of DATE_RULES) {
    const m = rule.re.exec(folded);
    if (!m) continue;
    const d = rule.date!(m, today);
    if (!d) continue;
    date = d;
    take(m);
    break;
  }

  let time: Time | undefined;
  let endTime: Time | undefined;
  for (const re of TIME_RES) {
    const m = re.exec(folded);
    const t = m && readTime(m);
    if (m && t) {
      time = t;
      endTime = readEnd(m, t);
      take(m);
      break;
    }
  }
  if (!time) {
    const m = NAMED_TIME.exec(folded);
    if (m) {
      time = `${m[1].startsWith("meio") ? "12" : "00"}:${m[2] ? "30" : "00"}`;
      take(m);
    }
  }

  if (!date && !time) return undefined;

  let title = text
    .split("")
    .filter((_, i) => !cut.some(([a, b]) => i >= a && i < b))
    .join("");
  const words = title.split(/\s+/).filter(Boolean);
  while (words.length && DANGLING.test(fold(words[0]))) words.shift();
  while (words.length && DANGLING.test(fold(words[words.length - 1]))) words.pop();
  title = words.join(" ");
  if (!title) return undefined;

  return { title: title[0].toUpperCase() + title.slice(1), date: date ?? today, ...(time ? { time } : {}), ...(endTime ? { endTime } : {}) };
}

const DAY_SHORT = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

/** "hoje · 18:00", "amanhã", "sex, 12 dez · 10:00–12:00". */
export function describeWhen(ev: Pick<QuickEvent, "date" | "time" | "endTime">, now: Date = new Date()): string {
  const today = toDateKey(now);
  const day =
    ev.date === today
      ? "hoje"
      : ev.date === addDays(today, 1)
        ? "amanhã"
        : `${DAY_SHORT[weekdayOf(fromDateKey(ev.date))]}, ${Number(ev.date.slice(8))} ${MONTHS[Number(ev.date.slice(5, 7)) - 1]}`;
  return ev.time ? `${day} · ${ev.time}${ev.endTime ? `–${ev.endTime}` : ""}` : day;
}
