import { describe, expect, it } from "vitest";
import { myEvents, mySchedule, myTreinos } from "@/lib/my-schedule";
import { timeToMinutes } from "@/lib/dates";
import { weekdayOf, fromDateKey } from "@/lib/dates";

const overlap = (a: [string, string], b: [string, string]) => timeToMinutes(a[0]) < timeToMinutes(b[1]) && timeToMinutes(b[0]) < timeToMinutes(a[1]);

describe("treinos", () => {
  const treinos = myTreinos();
  it("não coincidem com aulas, exames nem aulas de condução", () => {
    const { slots, exams } = mySchedule();
    const busy = [
      ...slots.map((s) => ({ date: s.date!, span: [s.start, s.end] as [string, string] })),
      ...exams.map((t) => ({ date: t.due!, span: [t.dueTime!, `${String(timeToMinutes(t.dueTime!) / 60 + 2).padStart(2, "0")}:00`] as [string, string] })),
      ...myEvents().map((e) => ({ date: e.date, span: [e.time!, `${String(timeToMinutes(e.time!) / 60 + 1).padStart(2, "0")}:00`] as [string, string] })),
    ];
    const clashes = treinos.filter((t) => busy.some((b) => b.date === t.date && overlap([t.time!, t.endTime!], b.span)));
    expect(clashes.map((t) => `${t.date} ${t.title}`)).toEqual([]);
  });
  it("só há treino de 2.ª, 3.ª, 5.ª, 6.ª e sábado; todos com hora e o fim depois do início", () => {
    for (const t of treinos) {
      expect([0, 1, 3, 4, 5]).toContain(weekdayOf(fromDateKey(t.date)));
      expect(timeToMinutes(t.endTime!)).toBeGreaterThan(timeToMinutes(t.time!));
    }
  });
});
