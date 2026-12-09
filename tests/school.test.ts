import { describe, expect, it } from "vitest";
import { currentAndNext } from "@/lib/school";
import type { ClassSlot } from "@/lib/types";

const s = (id: string, weekday: ClassSlot["weekday"], start: string, end: string): ClassSlot => ({ id, createdAt: "", subjectId: id, weekday, start, end });
const slots = [s("a", 0, "08:30", "10:00"), s("b", 0, "10:15", "11:45"), s("c", 2, "09:00", "10:30")];
// segunda, 7 dez 2026
const mon = (h: number, m = 0) => new Date(2026, 11, 7, h, m);

describe("aula atual e seguinte", () => {
  it("segunda 09:00", () => {
    const r = currentAndNext(slots, mon(9));
    expect(r.current?.id).toBe("a");
    expect(r.next?.slot.id).toBe("b");
  });
  it("hora de fim é exclusiva", () => {
    const r = currentAndNext(slots, mon(10));
    expect(r.current).toBeNull();
    expect(r.next?.slot.id).toBe("b");
  });
  it("depois da última aula salta para quarta", () => {
    const r = currentAndNext(slots, mon(12));
    expect(r.next).toEqual({ slot: slots[2], date: "2026-12-09" });
  });
  it("ao sábado a seguinte é segunda", () => {
    const r = currentAndNext(slots, new Date(2026, 11, 12, 10));
    expect(r.next).toEqual({ slot: slots[0], date: "2026-12-14" });
  });
  it("sem aulas", () => {
    expect(currentAndNext([], mon(9))).toEqual({ current: null, next: null });
  });
});
