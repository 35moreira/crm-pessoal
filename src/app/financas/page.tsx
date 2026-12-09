"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { BigNumber, Btn, Card, CardHeader, Dot, EmptyState, IconButton, PageHead, Seg, StatusPill } from "@/components/kit";
import { BalanceChart, MONTHS } from "@/features/finance/balance-chart";
import { InvoiceDialog, TransactionDialog } from "@/features/finance/forms";
import { monthKey, shiftMonth, toDateKey } from "@/lib/dates";
import { expensesByCategory, monthTotals, pendingInvoices } from "@/lib/finance";
import { formatEUR } from "@/lib/money";
import type { Invoice, Transaction } from "@/lib/types";
import { actions, useApp } from "@/store";

const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const monthName = (m: string) => MONTH_NAMES[Number(m.slice(5)) - 1];
const shortDate = (k: string) => `${Number(k.slice(8))} ${MONTHS[Number(k.slice(5, 7)) - 1]}`;

function signed(cents: number) {
  return `${cents >= 0 ? "+" : "−"}${formatEUR(Math.abs(cents))}`;
}

export default function FinancasPage() {
  const tx = useApp((s) => s.transactions);
  const invoices = useApp((s) => s.invoices);
  const thisMonth = monthKey(new Date());
  const today = toDateKey(new Date());
  const [month, setMonth] = useState(thisMonth);
  const [filter, setFilter] = useState<"todas" | "gasto" | "rendimento">("todas");
  const [txDlg, setTxDlg] = useState<{ tx?: Transaction; type?: Transaction["type"] } | null>(null);
  const [invDlg, setInvDlg] = useState<{ invoice?: Invoice } | null>(null);

  const cur = monthTotals(tx, month);
  const prev = monthTotals(tx, shiftMonth(month, -1));
  const prevName = monthName(shiftMonth(month, -1));
  const cats = expensesByCategory(tx, month);
  const pend = pendingInvoices(invoices, today);
  const series = Array.from({ length: 6 }, (_, i) => {
    const m = shiftMonth(month, i - 5);
    return { month: m, cents: monthTotals(tx, m).balanceCents };
  });
  const monthTx = tx
    .filter((t) => t.date.startsWith(month) && (filter === "todas" || t.type === filter))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const sortedInv = [...invoices].sort((a, b) => (a.status === b.status ? a.dueDate.localeCompare(b.dueDate) : a.status === "pendente" ? -1 : 1));

  return (
    <>
      <PageHead
        title="Finanças"
        soft={`${monthName(month)} ${month.slice(0, 4)}`}
        right={
          <>
            <IconButton icon={ChevronLeft} label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))} />
            <IconButton icon={ChevronRight} label="Mês seguinte" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= thisMonth} />
            <Btn onClick={() => setTxDlg({ type: "rendimento" })}>
              <Plus className="size-4" strokeWidth={1.5} /> Rendimento
            </Btn>
            <Btn variant="primary" onClick={() => setTxDlg({ type: "gasto" })}>
              <Plus className="size-4" strokeWidth={1.5} /> Gasto
            </Btn>
          </>
        }
      />
      <div className="mc-grid">
        <Card span={3}>
          <BigNumber value={cur.incomeCents} />
          <div className="label">Rendimentos</div>
          <div className="delta">{signed(cur.incomeCents - prev.incomeCents)} face a {prevName}</div>
        </Card>
        <Card span={3}>
          <BigNumber value={cur.expenseCents} />
          <div className="label">Gastos</div>
          <div className="delta">{signed(cur.expenseCents - prev.expenseCents)} face a {prevName}</div>
        </Card>
        <Card span={3}>
          <BigNumber value={cur.balanceCents} />
          <div className="label">Saldo do mês</div>
          <div className="delta">{signed(cur.balanceCents - prev.balanceCents)} face a {prevName}</div>
        </Card>
        <Card span={3}>
          <BigNumber value={pend.totalCents} />
          <div className="label">Faturas por receber</div>
          <div className="delta" style={pend.overdueCount ? { color: "var(--red-ink)" } : undefined}>
            {pend.list.length} {pend.list.length === 1 ? "fatura" : "faturas"}
            {pend.overdueCount ? ` · ${pend.overdueCount} atrasada${pend.overdueCount > 1 ? "s" : ""}` : ""}
          </div>
        </Card>

        <Card span={8}>
          <CardHeader title="Saldo por mês" meta={`${monthName(series[0].month)} a ${monthName(month)}`} />
          <BalanceChart points={series} />
        </Card>
        <Card span={4}>
          <CardHeader title="Gastos por categoria" meta={formatEUR(cur.expenseCents)} />
          {cats.length === 0 ? (
            <EmptyState title="Sem gastos neste mês" />
          ) : (
            <div className="list cats">
              {cats.map((c, i) => (
                <div className="item" key={c.category}>
                  <Dot tone={i === 0 ? "red" : "muted"} />
                  <span className="t" style={{ flex: 1 }}>
                    {c.category}
                  </span>
                  <span className="amount">{formatEUR(c.cents)}</span>
                  <div className="bar">
                    <i style={{ width: `${(c.cents / cats[0].cents) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card span={7}>
          <CardHeader
            title="Transações"
            meta={`${monthTx.length} ${month === thisMonth ? "este mês" : "no mês"}`}
            action={
              <Seg
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "todas", label: "Todas" },
                  { value: "gasto", label: "Gastos" },
                  { value: "rendimento", label: "Rendimentos" },
                ]}
              />
            }
          />
          {monthTx.length === 0 ? (
            <EmptyState title="Sem transações" action={<Btn onClick={() => setTxDlg({ type: "gasto" })}>Registar gasto</Btn>} />
          ) : (
            <>
              <div className="table-head">
                <span className="date">Data</span>
                <span style={{ flex: 1, paddingLeft: 18 }}>Descrição</span>
                <span className="cat">Categoria</span>
                <span className="amount">Valor</span>
              </div>
              <div className="list">
                {monthTx.map((t) => (
                  <div className="item" key={t.id} onClick={() => setTxDlg({ tx: t })} style={{ cursor: "pointer" }}>
                    <span className="date">{shortDate(t.date)}</span>
                    <Dot tone={t.type === "rendimento" ? "yellow" : "red"} />
                    <span className="t" style={{ flex: 1 }}>
                      {t.note || t.category}
                    </span>
                    <span className="cat">{t.category}</span>
                    <span className={`amount ${t.type === "rendimento" ? "in" : ""}`}>
                      {t.type === "rendimento" ? "+" : "−"}
                      {formatEUR(t.amountCents)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        <Card span={5}>
          <CardHeader title="Faturas" meta={`${pend.list.length} por receber`} action={<IconButton icon={Plus} label="Nova fatura" onClick={() => setInvDlg({})} />} />
          {sortedInv.length === 0 ? (
            <EmptyState title="Sem faturas" hint="Quando marcas uma fatura como paga, o rendimento entra sozinho" action={<Btn onClick={() => setInvDlg({})}>Nova fatura</Btn>} />
          ) : (
            <div className="list">
              {sortedInv.map((i) => {
                const late = i.status === "pendente" && i.dueDate < today;
                return (
                  <div className={`item ${i.status === "paga" ? "done" : ""}`} key={i.id} onClick={() => setInvDlg({ invoice: i })} style={{ cursor: "pointer" }}>
                    <Dot tone={i.status === "paga" ? "yellow" : late ? "red" : "blue"} />
                    <div className="txt">
                      <span className="t">{i.client}</span>
                      <span className="s">
                        {i.description ? `${i.description} · ` : ""}
                        {i.status === "paga" ? `paga a ${shortDate(i.paidAt ?? i.dueDate)}` : late ? `venceu a ${shortDate(i.dueDate)}` : `até ${shortDate(i.dueDate)}`}
                      </span>
                    </div>
                    <span className="amount">{formatEUR(i.amountCents)}</span>
                    <span className="slot" onClick={(e) => e.stopPropagation()}>
                      {i.status === "paga" ? (
                        <button type="button" title="Voltar a pendente" onClick={() => actions().setInvoicePaid(i.id, false, today)}>
                          <StatusPill tone="done">Paga</StatusPill>
                        </button>
                      ) : (
                        <button type="button" className="mini" onClick={() => actions().setInvoicePaid(i.id, true, today)} style={late ? { boxShadow: "none", background: "var(--red)" } : undefined}>
                          Marcar paga
                        </button>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {txDlg && <TransactionDialog open onOpenChange={(o) => !o && setTxDlg(null)} tx={txDlg.tx} type={txDlg.type} />}
      {invDlg && <InvoiceDialog open onOpenChange={(o) => !o && setInvDlg(null)} invoice={invDlg.invoice} />}
    </>
  );
}
