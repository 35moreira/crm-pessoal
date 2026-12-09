"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FormDialog } from "@/components/dialogs";
import { Chips, Field, FormActions, formStyle, row2 } from "@/components/form";
import { toDateKey } from "@/lib/dates";
import { parseEUR } from "@/lib/money";
import type { Invoice, Transaction } from "@/lib/types";
import { actions, useApp } from "@/store";

const centsToInput = (c?: number) => (c === undefined ? "" : (c / 100).toFixed(2).replace(".", ","));

export function TransactionDialog({
  open,
  onOpenChange,
  tx,
  type: presetType = "gasto",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  tx?: Transaction;
  type?: Transaction["type"];
}) {
  const categories = useApp((s) => s.categories);
  const [type, setType] = useState<Transaction["type"]>(tx?.type ?? presetType);
  const [amount, setAmount] = useState(centsToInput(tx?.amountCents));
  const [category, setCategory] = useState(tx?.category ?? (presetType === "rendimento" ? "Clientes" : categories[0] ?? "Outros"));
  const [date, setDate] = useState(tx?.date ?? toDateKey(new Date()));
  const [note, setNote] = useState(tx?.note ?? "");
  const close = () => onOpenChange(false);
  const cats = categories.includes(category) ? categories : [...categories, category];
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={tx ? "Editar transação" : type === "gasto" ? "Novo gasto" : "Novo rendimento"}>
      <form
        style={formStyle}
        onSubmit={(e) => {
          e.preventDefault();
          const cents = parseEUR(amount);
          if (cents === null || cents === 0) return toast.error("Valor inválido. Escreve, por exemplo, 12,50");
          const data = { type, amountCents: cents, category, date, note: note.trim() || undefined };
          if (tx) actions().update("transactions", tx.id, data);
          else actions().add("transactions", data);
          toast.success(tx ? "Transação atualizada" : type === "gasto" ? "Gasto registado" : "Rendimento registado");
          close();
        }}
      >
        {/* o rendimento de uma fatura muda-se pela fatura */}
        {!tx?.invoiceId && (
          <Field label="Tipo" group>
            <Chips value={type} onChange={setType} options={[{ value: "gasto", label: "Gasto" }, { value: "rendimento", label: "Rendimento" }]} />
          </Field>
        )}
        <div style={row2}>
          <Field label="Valor (€)">
            <input className="input" autoFocus inputMode="decimal" disabled={!!tx?.invoiceId} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="12,50" />
          </Field>
          <Field label="Data">
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Field>
        </div>
        <Field label="Categoria">
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Descrição">
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Almoço na cantina" />
        </Field>
        <FormActions
          onCancel={close}
          submitLabel={tx ? "Guardar" : "Registar"}
          onDelete={tx && !tx.invoiceId ? () => (actions().remove("transactions", tx.id), close()) : undefined}
        />
      </form>
    </FormDialog>
  );
}

export function InvoiceDialog({ open, onOpenChange, invoice }: { open: boolean; onOpenChange: (o: boolean) => void; invoice?: Invoice }) {
  const [client, setClient] = useState(invoice?.client ?? "");
  const [description, setDescription] = useState(invoice?.description ?? "");
  const [amount, setAmount] = useState(centsToInput(invoice?.amountCents));
  const [dueDate, setDueDate] = useState(invoice?.dueDate ?? toDateKey(new Date()));
  const close = () => onOpenChange(false);
  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title={invoice ? "Editar fatura" : "Nova fatura"}>
      <form
        style={formStyle}
        onSubmit={(e) => {
          e.preventDefault();
          const cents = parseEUR(amount);
          if (!client.trim()) return toast.error("Escreve o cliente");
          if (cents === null || cents === 0) return toast.error("Valor inválido. Escreve, por exemplo, 280,00");
          const data = { client: client.trim(), description: description.trim(), amountCents: cents, dueDate };
          if (invoice) actions().updateInvoice(invoice.id, data);
          else actions().add("invoices", { ...data, status: "pendente" });
          toast.success(invoice ? "Fatura atualizada" : "Fatura criada");
          close();
        }}
      >
        <Field label="Cliente">
          <input className="input" autoFocus value={client} onChange={(e) => setClient(e.target.value)} placeholder="Padaria Lima" />
        </Field>
        <Field label="Descrição">
          <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Logótipo e cartões" />
        </Field>
        <div style={row2}>
          <Field label="Valor (€)">
            <input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="280,00" />
          </Field>
          <Field label="Data limite">
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
          </Field>
        </div>
        <FormActions
          onCancel={close}
          submitLabel={invoice ? "Guardar" : "Criar fatura"}
          onDelete={invoice ? () => (actions().removeInvoice(invoice.id), close()) : undefined}
        />
      </form>
    </FormDialog>
  );
}
