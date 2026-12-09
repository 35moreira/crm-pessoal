import { describe, expect, it } from "vitest";
import { bucketTasks, minutesLeft, snooze } from "@/lib/tasks";
import type { Task } from "@/lib/types";

const t = (p: Partial<Task>): Task => ({
  id: Math.random().toString(36),
  createdAt: "",
  title: "x",
  priority: "media",
  area: "pessoal",
  kind: "tarefa",
  done: false,
  ...p,
});
// Quarta, 9 dez 2026
const at = (h: number, m = 0, day = 9) => new Date(2026, 11, day, h, m);

describe("tarefas", () => {
  it("tarefa de hoje sem hora não está atrasada às 18:00, mas está no dia seguinte", () => {
    const x = t({ due: "2026-12-09" });
    expect(bucketTasks([x], at(18)).today).toContain(x);
    expect(bucketTasks([x], at(9, 0, 10)).overdue).toContain(x);
  });
  it("hora limite: atrasada às 15:01 e faltam 40 min às 14:20", () => {
    const x = t({ due: "2026-12-09", dueTime: "15:00" });
    expect(bucketTasks([x], at(15, 1)).overdue).toContain(x);
    expect(minutesLeft(x, at(14, 20))).toBe(40);
  });
  it("semana vai até domingo", () => {
    const mon = new Date(2026, 11, 7, 10); // segunda
    const sun = t({ due: "2026-12-13" });
    const nextMon = t({ due: "2026-12-14" });
    const b = bucketTasks([sun, nextMon], mon);
    expect(b.week).toContain(sun);
    expect(b.later).toContain(nextMon);
  });
  it("feitas só aparecem em done; sem data em noDate", () => {
    const d = t({ due: "2026-12-01", done: true });
    const n = t({});
    const b = bucketTasks([d, n], at(10));
    expect(b.done).toEqual([d]);
    expect(b.overdue).toEqual([]);
    expect(b.noDate).toEqual([n]);
  });
  it("ordena por hora e depois por prioridade", () => {
    const a = t({ due: "2026-12-09", priority: "baixa" });
    const b = t({ due: "2026-12-09", priority: "alta" });
    const c = t({ due: "2026-12-09", dueTime: "11:00" });
    expect(bucketTasks([a, b, c], at(10)).today).toEqual([c, b, a]);
  });
  it("adiar 1 h e adiar para amanhã", () => {
    expect(snooze(t({ due: "2026-12-09", dueTime: "15:00" }), "1h", at(14, 20))).toEqual({ due: "2026-12-09", dueTime: "15:20" });
    expect(snooze(t({}), "1h", at(23, 30))).toEqual({ due: "2026-12-10", dueTime: "00:30" });
    expect(snooze(t({ due: "2026-12-09", dueTime: "15:00" }), "amanha", at(14))).toEqual({ due: "2026-12-10", dueTime: "15:00" });
  });
});
