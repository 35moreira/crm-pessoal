import { describe, expect, it } from "vitest";
import { isDue, streaks } from "@/lib/habits";
import { goalProgress, periodKeyFor } from "@/lib/goals";
import type { Goal, Habit, HabitLog } from "@/lib/types";

const weekdays: Habit = { id: "h", createdAt: "", name: "Estudar", weekdays: [0, 1, 2, 3, 4] };
const log = (...dates: string[]): HabitLog[] => dates.map((date) => ({ habitId: "h", date }));

describe("hábitos", () => {
  it("isDue respeita os dias", () => {
    expect(isDue(weekdays, "2026-12-07")).toBe(true); // segunda
    expect(isDue(weekdays, "2026-12-12")).toBe(false); // sábado
  });
  it("hoje por fazer não quebra; fim de semana não aplicável é ignorado", () => {
    // hoje terça 8; feitos sex 4, seg 7 e qui 3
    const r = streaks(weekdays, log("2026-12-03", "2026-12-04", "2026-12-07"), "2026-12-08");
    expect(r.current).toBe(3);
  });
  it("falhar um dia aplicável que não hoje volta a 0", () => {
    expect(streaks(weekdays, log("2026-12-03", "2026-12-04"), "2026-12-08").current).toBe(0);
  });
  it("descanso não quebra nem soma à sequência", () => {
    // hoje terça 8; feitos qui 3 e seg 7, descanso sex 4
    const logs = [...log("2026-12-03", "2026-12-07"), { habitId: "h", date: "2026-12-04", rest: true as const }];
    const r = streaks(weekdays, logs, "2026-12-08");
    expect(r.current).toBe(2);
    expect(r.best).toBe(2);
  });
  it("só descansos não fazem sequência", () => {
    expect(streaks(weekdays, [{ habitId: "h", date: "2026-12-07", rest: true }], "2026-12-08")).toEqual({ current: 0, best: 0 });
  });
  it("best é a maior sequência", () => {
    const r = streaks(weekdays, log("2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-12-07"), "2026-12-08");
    expect(r.best).toBe(4);
    expect(r.current).toBe(1);
  });
});

describe("goals", () => {
  const g = (items: boolean[], done = false): Goal => ({ id: "g", createdAt: "", period: "mes", periodKey: "2026-12", title: "x", done, items: items.map((d, i) => ({ id: String(i), title: "i", done: d })) });
  it("progresso pelos subitens", () => expect(goalProgress(g([true, true, false, false]))).toBe(0.5));
  it("sem subitens usa done", () => {
    expect(goalProgress(g([], true))).toBe(1);
    expect(goalProgress(g([]))).toBe(0);
  });
  it("chave do período", () => {
    expect(periodKeyFor("mes", new Date(2026, 11, 9))).toBe("2026-12");
    expect(periodKeyFor("ano", new Date(2026, 11, 9))).toBe("2026");
  });
});
