import { addDays, fromDateKey, weekdayOf } from "./dates";
import { newId } from "./ids";
import type { CalEvent, ClassSlot, Subject, Task } from "./types";

// Horário do 1.º semestre (dez/26 – mar/27), transcrito da folha da escola.
// As cores seguem a legenda, um pouco mais claras para o texto escuro se ler.
const UC: Record<string, { name: string; color: string }> = {
  CLP: { name: "Comunicar em Língua Portuguesa", color: "#FBEFA6" },
  EMP: { name: "Empreendedorismo", color: "#E8D5F5" },
  TDWD: { name: "Técnicas de Design e Web Design", color: "#DCEAF8" },
  PCAI: { name: "Programação Criativa e Artes Interativas", color: "#C3DDF3" },
  FAM: { name: "Ferramentas de Autor Multimédia", color: "#A9CCEB" },
  CGA3: { name: "Computação Gráfica e Animação 3D", color: "#8DB6E3" },
  PSM: { name: "Projeto de Sistemas Multimédia", color: "#7FA3CF" },
  RE: { name: "Reunião de Estágio", color: "#F2B454" },
};

// data · sigla horas [docente] ; … (JR, IM e RR aparecem na folha ao lado de PSM)
const AULAS = `
2026-12-02 TDWD 09-13
2026-12-03 PSM 09-13 JR; PCAI 14-18
2026-12-05 CGA3 09-13
2026-12-07 FAM 09-13
2026-12-09 TDWD 09-13; CLP 14-18
2026-12-10 PSM 09-13 IM; PCAI 14-18
2026-12-11 CLP 14-18
2026-12-12 CGA3 09-13
2026-12-14 FAM 09-13; PSM 14-18 JR
2026-12-15 CLP 09-13; EMP 14-18
2026-12-16 TDWD 09-13; CLP 14-18
2026-12-17 PSM 09-13 IM; PCAI 14-18
2026-12-19 CGA3 09-13
2027-01-04 FAM 09-13; PSM 14-18 JR
2027-01-05 RE 11-13; EMP 14-18
2027-01-06 TDWD 09-13; CLP 14-18
2027-01-07 PSM 09-13 IM; PCAI 14-18
2027-01-09 CGA3 09-13
2027-01-11 FAM 09-13; PSM 14-18 JR
2027-01-12 RE 11-13; EMP 14-18
2027-01-13 TDWD 09-13; CLP 14-16
2027-01-14 PSM 09-13 IM; PCAI 14-18
2027-01-16 CGA3 09-13
2027-01-18 FAM 09-13; PSM 14-18 JR
2027-01-19 RE 11-13; EMP 14-18
2027-01-20 TDWD 09-13
2027-01-21 PSM 09-13 IM; PCAI 14-18
2027-01-23 CGA3 09-13
2027-01-25 FAM 09-13; TDWD 15-18
2027-01-26 CLP 09-13; EMP 14-18
2027-01-27 TDWD 09-13; CLP 14-18
2027-01-28 PSM 09-13 IM; RE 14-16
2027-01-30 CGA3 09-13
2027-02-01 FAM 09-13; TDWD 15-17
2027-02-02 EMP 14-18
2027-02-03 TDWD 09-13
2027-02-04 PSM 09-13 IM; PSM 14-16 IM
2027-02-06 CGA3 09-13
2027-02-11 PSM 09-13 IM; PSM 14-16 IM
2027-02-13 CGA3 09-12
2027-02-15 FAM 09-12; TDWD 15-17
2027-02-16 EMP 14-16
2027-02-17 TDWD 09-13
2027-02-18 PSM 09-13 IM; PSM 14-16 IM
2027-02-19 PSM 09-13 RR
2027-02-24 TDWD 09-13
2027-02-25 PSM 09-13 IM; PSM 14-16 IM
`;

// época de exames (1.º sem.): os blocos de março
const EXAMES = `
2027-03-01 FAM 09-11
2027-03-03 CLP 14-16
2027-03-05 PCAI 14-16
2027-03-09 EMP 14-16
2027-03-13 CGA3 09-11
2027-03-17 TDWD 10-12
`;

const hh = (h: string) => `${h.padStart(2, "0")}:00`;

function parse(text: string) {
  return text
    .trim()
    .split("\n")
    .flatMap((line) => {
      const [date, rest] = [line.slice(0, 10), line.slice(11)];
      return rest.split(";").map((part) => {
        const [code, hours, teacher] = part.trim().split(/\s+/);
        if (!UC[code]) throw new Error(`Sigla desconhecida: ${code}`);
        const [a, b] = hours.split("-");
        return { date, code, start: hh(a), end: hh(b), teacher };
      });
    });
}

export function mySchedule(): { subjects: Subject[]; slots: ClassSlot[]; exams: Task[] } {
  const createdAt = new Date().toISOString();
  const ids = Object.fromEntries(Object.keys(UC).map((code) => [code, newId()]));
  const subjects = Object.entries(UC).map(([code, u]) => ({ id: ids[code], createdAt, name: u.name, short: code, color: u.color }));
  const slots = parse(AULAS).map((r) => ({
    id: newId(),
    createdAt,
    subjectId: ids[r.code],
    date: r.date,
    weekday: weekdayOf(fromDateKey(r.date)),
    start: r.start,
    end: r.end,
    teacher: r.teacher,
  }));
  const exams = parse(EXAMES).map((r) => ({
    id: newId(),
    createdAt,
    title: `Exame de ${UC[r.code].name}`,
    due: r.date,
    dueTime: r.start,
    priority: "alta" as const,
    area: "escola" as const,
    subjectId: ids[r.code],
    kind: "teste" as const,
    done: false,
  }));
  return { subjects, slots, exams };
}

const OLD_SAMPLE = ["Física e Química", "História", "Inglês", "Matemática A", "Português"];

/** As disciplinas inventadas do exemplo antigo, e só essas. */
export function isOldSample(subjects: Subject[]): boolean {
  const names = subjects.map((s) => s.name).sort();
  return names.length === OLD_SAMPLE.length && names.every((n, i) => n === OLD_SAMPLE[i]);
}

// aulas de condução (eventos do calendário)
const CONDUCAO = ["2026-12-09 18:00", "2026-12-11 17:00", "2026-12-14 20:00", "2026-12-15 18:00", "2026-12-16 18:00"];

export function myEvents(): CalEvent[] {
  const createdAt = new Date().toISOString();
  return CONDUCAO.map((s) => ({ id: newId(), createdAt, title: "Aula de condução", date: s.slice(0, 10), time: s.slice(11) }));
}

// rotina de treino semanal (0 = segunda … 6 = domingo); 4.ª e domingo são descanso.
// Horas escolhidas à volta do horário: aulas das 9h às 13h e das 14h às 18h (seg–qui) e sábado de manhã,
// por isso corrida antes das 9h, treino de seg–ter–qui depois das 18h e sexta/sábado à tarde.
const TREINO_SEMANA: Record<number, [title: string, start: string, end: string][]> = {
  0: [["Corrida", "07:30", "08:30"], ["Push", "18:30", "20:00"]],
  1: [["Pernas", "18:30", "20:00"]],
  3: [["Corrida", "07:30", "08:30"], ["Pull", "18:30", "20:00"]],
  4: [["Ombro, bíceps e tríceps", "17:00", "18:30"]],
  5: [["Pernas", "15:00", "16:30"]],
};

/** Treinos semanais como eventos com hora, de `from` a `to` (inclusive). */
export function myTreinos(from = "2026-12-21", to = "2027-03-31"): CalEvent[] {
  const createdAt = new Date().toISOString();
  const out: CalEvent[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const [title, time, endTime] of TREINO_SEMANA[weekdayOf(fromDateKey(d))] ?? []) out.push({ id: newId(), createdAt, title, date: d, time, endTime });
  }
  return out;
}

/** Sigla de uma UC pelo nome (para dados importados antes de haver siglas). */
export const shortFor = (name: string) => Object.entries(UC).find(([, u]) => u.name === name)?.[0];
