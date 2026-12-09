import { describe, expect, it } from "vitest";
import { exportBackup, parseBackup } from "@/lib/backup";
import { emptyData, type AppData } from "@/lib/types";

const base = { id: "x", createdAt: "2026-12-09T10:00:00.000Z" };
export const sample = (): AppData => ({
  ...emptyData(),
  subjects: [{ ...base, name: "Matemática", color: "#FFE171" }],
  classSlots: [{ ...base, subjectId: "x", weekday: 0, start: "08:30", end: "10:00", room: "2.14" }],
  tasks: [{ ...base, title: "Teste", priority: "alta", area: "escola", kind: "teste", done: false, due: "2026-12-11" }],
  transactions: [{ ...base, type: "gasto", amountCents: 840, category: "Comida", date: "2026-12-09" }],
  invoices: [{ ...base, client: "Padaria Lima", description: "Logótipo", amountCents: 28000, dueDate: "2026-12-15", status: "pendente" }],
  habits: [{ ...base, name: "Ler", weekdays: [0, 1, 2, 3, 4] }],
  habitLogs: [{ habitId: "x", date: "2026-12-08" }],
  goals: [{ ...base, period: "mes", periodKey: "2026-12", title: "Poupar", done: false, items: [{ id: "i", title: "a", done: true }] }],
  events: [{ ...base, title: "Jantar", date: "2026-12-12", time: "20:00" }],
  notes: [{ ...base, title: "Ideias", content: [{ type: "paragraph" }], updatedAt: base.createdAt }],
});

describe("backup", () => {
  it("exportar e importar devolve o mesmo estado", () => {
    const d = sample();
    expect(parseBackup(exportBackup(d))).toEqual(d);
  });
  it("rejeita ficheiros inválidos", () => {
    expect(() => parseBackup("{}")).toThrow("Ficheiro inválido");
    expect(() => parseBackup('{"app":"outra","version":1,"data":{}}')).toThrow("Ficheiro inválido");
    expect(() => parseBackup("não é json")).toThrow("Ficheiro inválido");
    const missing = JSON.parse(exportBackup(sample()));
    delete missing.data.tasks;
    expect(() => parseBackup(JSON.stringify(missing))).toThrow("Ficheiro inválido");
  });
  it("um backup de antes dos atalhos importa com a lista vazia", () => {
    const old = JSON.parse(exportBackup(sample()));
    delete old.data.links;
    expect(parseBackup(JSON.stringify(old)).links).toEqual([]);
  });
});
