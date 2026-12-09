import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { get } from "idb-keyval";
import type { StateStorage } from "zustand/middleware";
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

describe("falha a ler os dados", () => {
  it("não grava por cima e marca erro", async () => {
    const writes: string[] = [];
    const broken: StateStorage = {
      getItem: () => Promise.reject(new Error("Connection to Indexed Database server lost")),
      setItem: async (_k, v) => {
        writes.push(v);
      },
      removeItem: async () => {},
    };
    const s = createAppStore(broken);
    await s.persist.rehydrate().catch(() => {});
    await wait();
    s.getState().add("events", { title: "Depois do erro", date: "2026-12-12" });
    await wait();
    expect(writes).toEqual([]);
    expect(s.getState().hasHydrated).toBe(false);
    expect(s.getState().hydrateError).toBe(true);
  });
});

describe("fatura paga editada", () => {
  it("o rendimento ligado acompanha o valor", async () => {
    const s = createAppStore();
    await s.persist.rehydrate();
    s.getState().resetAll();
    const id = s.getState().add("invoices", { client: "Padaria Lima", description: "Site", amountCents: 28000, dueDate: "2026-12-15", status: "pendente" });
    s.getState().setInvoicePaid(id, true, "2026-12-09");
    s.getState().updateInvoice(id, { amountCents: 30000 });
    const linked = s.getState().transactions.filter((t) => t.invoiceId === id);
    expect(linked).toHaveLength(1);
    expect(linked[0].amountCents).toBe(30000);
  });
});

describe("vários separadores", () => {
  it("avisa os outros só quando os dados mudam", async () => {
    let sent = 0;
    const s = createAppStore(undefined, () => sent++);
    await s.persist.rehydrate();
    await wait();
    const before = sent;
    s.getState().add("events", { title: "Novo", date: "2026-12-12" });
    await wait();
    expect(sent).toBe(before + 1);
    await s.persist.rehydrate();
    await wait();
    expect(sent).toBe(before + 1);
  });
});

describe("importar o meu horário", () => {
  it("substitui disciplinas e aulas e não duplica exames", async () => {
    const s = createAppStore();
    await s.persist.rehydrate();
    s.getState().resetAll();
    s.getState().add("subjects", { name: "Velha", color: "#fff" });
    const { mySchedule } = await import("@/lib/my-schedule");
    s.getState().importSchedule(mySchedule());
    s.getState().importSchedule(mySchedule());
    expect(s.getState().subjects.map((x) => x.name)).not.toContain("Velha");
    expect(s.getState().tasks.filter((t) => t.title.startsWith("Exame"))).toHaveLength(6);
  });
});
