import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { get } from "idb-keyval";
import { createAppStore, STORE_KEY } from "@/store/app-store";

const wait = () => new Promise((r) => setTimeout(r, 20));

describe("store persistido", () => {
  it("os dados sobrevivem a um store novo", async () => {
    const a = createAppStore();
    await a.persist.rehydrate();
    a.getState().add("events", { title: "Jantar", date: "2026-12-12" });
    await wait();
    const b = createAppStore();
    await b.persist.rehydrate();
    expect(b.getState().events.map((e) => e.title)).toContain("Jantar");
    expect(b.getState().hasHydrated).toBe(true);
  });

  it("um store acabado de criar não apaga dados guardados antes de hidratar", async () => {
    const a = createAppStore();
    await a.persist.rehydrate();
    a.getState().resetAll();
    a.getState().add("events", { title: "Guardado", date: "2026-12-12" });
    await wait();
    const b = createAppStore();
    expect(b.getState().hasHydrated).toBe(false);
    await wait();
    const raw = (await get(STORE_KEY)) as string;
    expect(raw).toContain("Guardado");
    await b.persist.rehydrate();
    expect(b.getState().events.map((e) => e.title)).toEqual(["Guardado"]);
  });

  it("add, update e remove", async () => {
    const s = createAppStore();
    await s.persist.rehydrate();
    s.getState().resetAll();
    const id = s.getState().add("events", { title: "A", date: "2026-12-12" });
    s.getState().update("events", id, { title: "B" });
    expect(s.getState().events[0].title).toBe("B");
    s.getState().remove("events", id);
    expect(s.getState().events).toHaveLength(0);
  });
});
