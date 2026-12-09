import { monthKey, yearKey } from "./dates";
import type { Goal } from "./types";

export function goalProgress(g: Goal): number {
  if (!g.items.length) return g.done ? 1 : 0;
  return g.items.filter((i) => i.done).length / g.items.length;
}

export function periodKeyFor(period: Goal["period"], d: Date): string {
  return period === "mes" ? monthKey(d) : yearKey(d);
}
