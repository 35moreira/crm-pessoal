import { describe, expect, it } from "vitest";
import { mySchedule } from "@/lib/my-schedule";
import { currentAndNext, slotOn } from "@/lib/school";
import { timeToMinutes } from "@/lib/dates";
import type { ClassSlot } from "@/lib/types";

const slot = (p: Partial<ClassSlot>): ClassSlot => ({ id: "x", createdAt: "", subjectId: "s", weekday: 0, start: "09:00", end: "13:00", ...p });

describe("aulas com data", () => {
  it("uma aula com data só conta nesse dia", () => {
    const s = slot({ date: "2026-12-09", weekday: 2 });
    expect(slotOn(s, "2026-12-09")).toBe(true);
    expect(slotOn(s, "2026-12-16")).toBe(false);
    expect(slotOn(slot({ weekday: 2 }), "2026-12-16")).toBe(true);
  });
  it("a seguir salta as férias de Natal", () => {
    const { slots } = mySchedule();
    const { current, next } = currentAndNext(slots, new Date(2026, 11, 20, 10, 0));
    expect(current).toBeNull();
    expect(next?.date).toBe("2027-01-04");
    expect(next?.slot.start).toBe("09:00");
  });
  it("agora numa aula de sábado", () => {
    const { slots, subjects } = mySchedule();
    const { current } = currentAndNext(slots, new Date(2026, 11, 5, 10, 0));
    expect(subjects.find((s) => s.id === current?.subjectId)?.name).toBe("Computação Gráfica e Animação 3D");
  });
});

describe("o meu horário", () => {
  const { subjects, slots, exams } = mySchedule();
  it("8 unidades curriculares e todas as aulas ligadas", () => {
    expect(subjects).toHaveLength(8);
    expect(slots.every((s) => subjects.some((x) => x.id === s.subjectId))).toBe(true);
  });
  it("sem aulas sobrepostas nem ao domingo", () => {
    for (const a of slots) {
      expect(a.weekday).not.toBe(6);
      expect(timeToMinutes(a.end)).toBeGreaterThan(timeToMinutes(a.start));
      const clash = slots.find((b) => b !== a && b.date === a.date && timeToMinutes(b.start) < timeToMinutes(a.end) && timeToMinutes(a.start) < timeToMinutes(b.end));
      expect(clash).toBeUndefined();
    }
  });
  it("9 dez: TDWD de manhã e CLP à tarde; 6 exames em março", () => {
    const day = slots.filter((s) => s.date === "2026-12-09").map((s) => `${subjects.find((x) => x.id === s.subjectId)?.name} ${s.start}-${s.end}`);
    expect(day).toEqual(["Técnicas de Design e Web Design 09:00-13:00", "Comunicar em Língua Portuguesa 14:00-18:00"]);
    expect(exams).toHaveLength(6);
    expect(exams.every((e) => e.kind === "teste" && e.due!.startsWith("2027-03"))).toBe(true);
  });
});

describe("trocar as disciplinas do exemplo antigo", () => {
  it("só troca quando são exatamente as 5 inventadas", async () => {
    const { isOldSample } = await import("@/lib/my-schedule");
    const sub = (name: string) => ({ id: name, createdAt: "", name, color: "#fff" });
    const old = ["Matemática A", "Português", "Física e Química", "História", "Inglês"].map(sub);
    expect(isOldSample(old)).toBe(true);
    expect(isOldSample([...old, sub("Outra")])).toBe(false);
    expect(isOldSample(mySchedule().subjects)).toBe(false);
  });
});

describe("aulas de condução", () => {
  it("5 aulas em dezembro com a hora certa", async () => {
    const { myEvents } = await import("@/lib/my-schedule");
    expect(myEvents().map((e) => `${e.date} ${e.time}`)).toEqual([
      "2026-12-09 18:00",
      "2026-12-11 17:00",
      "2026-12-14 20:00",
      "2026-12-15 18:00",
      "2026-12-16 18:00",
    ]);
    expect(myEvents().every((e) => e.title === "Aula de condução")).toBe(true);
  });
});
