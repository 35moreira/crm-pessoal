import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { expensesByCategory, monthTotals, pendingInvoices } from "@/lib/finance";
import type { Invoice, Transaction } from "@/lib/types";
import { createAppStore } from "@/store/app-store";

const tx = (type: Transaction["type"], amountCents: number, date: string, category = "Comida"): Transaction => ({ id: date + amountCents, createdAt: "", type, amountCents, date, category });

describe("finanças", () => {
  const list = [tx("rendimento", 10000, "2026-12-01"), tx("gasto", 2500, "2026-12-03"), tx("gasto", 500, "2026-12-04", "Lazer"), tx("gasto", 9999, "2026-11-30")];
  it("totais do mês ignoram outros meses", () => {
    expect(monthTotals(list, "2026-12")).toEqual({ incomeCents: 10000, expenseCents: 3000, balanceCents: 7000 });
  });
  it("gastos por categoria sem rendimentos, por ordem", () => {
    expect(expensesByCategory(list, "2026-12")).toEqual([
      { category: "Comida", cents: 2500 },
      { category: "Lazer", cents: 500 },
    ]);
  });
  it("faturas pendentes contam as atrasadas", () => {
    const inv = (dueDate: string, status: Invoice["status"]): Invoice => ({ id: dueDate, createdAt: "", client: "c", description: "d", amountCents: 1000, dueDate, status });
    const r = pendingInvoices([inv("2026-12-05", "pendente"), inv("2026-12-15", "pendente"), inv("2026-12-01", "paga")], "2026-12-09");
    expect(r.totalCents).toBe(2000);
    expect(r.overdueCount).toBe(1);
    expect(r.list).toHaveLength(2);
  });
  it("marcar paga duas vezes cria um só rendimento; desmarcar remove-o", async () => {
    const s = createAppStore();
    await s.persist.rehydrate();
    s.getState().resetAll();
    const id = s.getState().add("invoices", { client: "Padaria Lima", description: "Logótipo", amountCents: 28000, dueDate: "2026-12-15", status: "pendente" });
    s.getState().setInvoicePaid(id, true, "2026-12-09");
    s.getState().setInvoicePaid(id, true, "2026-12-09");
    const linked = () => s.getState().transactions.filter((t) => t.invoiceId === id);
    expect(linked()).toHaveLength(1);
    expect(linked()[0]).toMatchObject({ type: "rendimento", amountCents: 28000, category: "Clientes", date: "2026-12-09" });
    s.getState().setInvoicePaid(id, false, "2026-12-09");
    expect(linked()).toHaveLength(0);
    s.getState().setInvoicePaid(id, true, "2026-12-09");
    s.getState().removeInvoice(id);
    expect(linked()).toHaveLength(0);
  });
});
