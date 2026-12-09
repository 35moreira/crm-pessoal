import type { DateKey, Invoice, Transaction } from "./types";

export function monthTotals(tx: Transaction[], month: string) {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const t of tx) {
    if (!t.date.startsWith(month)) continue;
    if (t.type === "rendimento") incomeCents += t.amountCents;
    else expenseCents += t.amountCents;
  }
  return { incomeCents, expenseCents, balanceCents: incomeCents - expenseCents };
}

export function expensesByCategory(tx: Transaction[], month: string): { category: string; cents: number }[] {
  const m = new Map<string, number>();
  for (const t of tx) if (t.type === "gasto" && t.date.startsWith(month)) m.set(t.category, (m.get(t.category) ?? 0) + t.amountCents);
  return [...m].map(([category, cents]) => ({ category, cents })).sort((a, b) => b.cents - a.cents);
}

export function pendingInvoices(inv: Invoice[], today: DateKey) {
  const list = inv.filter((i) => i.status === "pendente").sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return {
    list,
    totalCents: list.reduce((s, i) => s + i.amountCents, 0),
    overdueCount: list.filter((i) => i.dueDate < today).length,
  };
}

export function incomeForInvoice(inv: Invoice, paidAt: DateKey): Omit<Transaction, "id" | "createdAt"> {
  return {
    type: "rendimento",
    amountCents: inv.amountCents,
    category: "Clientes",
    date: paidAt,
    note: `${inv.client} — ${inv.description}`,
    invoiceId: inv.id,
  };
}
