import { describe, expect, it } from "vitest";
import { calendarItems } from "@/lib/calendar";
import { emptyData, type AppData } from "@/lib/types";

const b = { createdAt: "" };
const data = (): AppData => ({
  ...emptyData(),
  subjects: [{ ...b, id: "m", name: "Matemática", color: "#FFE171" }],
  classSlots: [{ ...b, id: "s", subjectId: "m", weekday: 0, start: "10:15", end: "11:45" }],
  tasks: [
    { ...b, id: "t1", title: "Sem data", priority: "media", area: "pessoal", kind: "tarefa", done: false },
    { ...b, id: "t2", title: "Com data", priority: "media", area: "pessoal", kind: "tarefa", done: false, due: "2026-12-08" },
  ],
  invoices: [
    { ...b, id: "i1", client: "Paga", description: "", amountCents: 1, dueDate: "2026-12-09", status: "paga" },
    { ...b, id: "i2", client: "Pendente", description: "", amountCents: 1, dueDate: "2026-12-09", status: "pendente" },
  ],
  events: [{ ...b, id: "e", title: "Reunião", date: "2026-12-07", time: "09:00" }],
});

describe("calendário", () => {
  const items = calendarItems(data(), "2026-12-07", "2026-12-13");
  it("expande aulas para os dias da semana", () => {
    expect(items.filter((i) => i.kind === "aula")).toEqual([
      expect.objectContaining({ date: "2026-12-07", time: "10:15", endTime: "11:45", title: "Matemática", color: "#FFE171" }),
    ]);
  });
  it("tarefas sem data e faturas pagas ficam de fora", () => {
    expect(items.map((i) => i.title)).not.toContain("Sem data");
    expect(items.map((i) => i.title)).not.toContain("Paga");
    expect(items.map((i) => i.title)).toContain("Pendente");
  });
  it("ordena por data e hora", () => {
    const mon = items.filter((i) => i.date === "2026-12-07").map((i) => i.title);
    expect(mon).toEqual(["Reunião", "Matemática"]);
  });
});
