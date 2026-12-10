import { describe, expect, it } from "vitest";
import type { StateStorage } from "zustand/middleware";
import { syncedStorage, type Remote } from "@/store/sync";

const mem = (): StateStorage & { m: Map<string, string> } => {
  const m = new Map<string, string>();
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};
const cloud = () => {
  let row: { data: string; at: string } | null = null;
  let n = 0;
  const r: Remote & { row: () => typeof row; set: (d: string) => void } = {
    pull: async () => row,
    push: async (data) => ((row = { data, at: `t${++n}` }), row.at),
    row: () => row,
    set: (d) => void (row = { data: d, at: `t${++n}` }),
  };
  return r;
};
const flush = () => new Promise((r) => setTimeout(r, 5));

describe("syncedStorage", () => {
  it("primeiro aparelho envia o que tem; o segundo, vazio, adota a nuvem", async () => {
    const c = cloud();
    const mac = mem();
    mac.m.set("k", "MAC");
    expect(await syncedStorage(mac, c, 0).getItem("k")).toBe("MAC");
    expect(c.row()?.data).toBe("MAC");

    const phone = mem();
    phone.m.set("k", "VAZIO");
    expect(await syncedStorage(phone, c, 0).getItem("k")).toBe("MAC");
    expect(phone.m.get("k")).toBe("MAC");
  });

  it("gravar envia; outro aparelho apanha ao voltar a ler", async () => {
    const c = cloud();
    const a = mem();
    const b = mem();
    const sa = syncedStorage(a, c, 0);
    const sb = syncedStorage(b, c, 0);
    await sa.setItem("k", "v1");
    await flush();
    expect(await sb.getItem("k")).toBe("v1");
    await sb.setItem("k", "v2");
    await flush();
    expect(await sa.getItem("k")).toBe("v2");
  });

  it("sem rede fica local e envia depois", async () => {
    const c = cloud();
    const a = mem();
    let offline = true;
    const flaky: Remote = {
      pull: () => (offline ? Promise.reject(new Error("x")) : c.pull()),
      push: (d) => (offline ? Promise.reject(new Error("x")) : c.push(d)),
    };
    const s = syncedStorage(a, flaky, 0);
    await s.getItem("k");
    await s.setItem("k", "offline");
    await flush();
    expect(c.row()).toBeNull();
    offline = false;
    expect(await s.getItem("k")).toBe("offline");
    expect(c.row()?.data).toBe("offline");
  });

  it("sem nuvem configurada é só o aparelho", async () => {
    const a = mem();
    const s = syncedStorage(a, null, 0);
    await s.setItem("k", "x");
    expect(await s.getItem("k")).toBe("x");
  });
});
