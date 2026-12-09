"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Btn, Card, CardHeader, Check, EmptyState, IconButton, PageHead, ProgressBar, Seg } from "@/components/kit";
import { FormDialog } from "@/components/dialogs";
import { Field, FormActions, formStyle } from "@/components/form";
import { shiftMonth } from "@/lib/dates";
import { goalProgress, periodKeyFor } from "@/lib/goals";
import type { Goal } from "@/lib/types";
import { actions, useApp } from "@/store";

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const label = (period: Goal["period"], key: string) => (period === "mes" ? `${MONTHS[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}` : key);
const shift = (period: Goal["period"], key: string, n: number) => (period === "mes" ? shiftMonth(key, n) : String(Number(key) + n));

function GoalCard({ goal }: { goal: Goal }) {
  const [item, setItem] = useState("");
  const p = goalProgress(goal);
  const done = goal.items.filter((i) => i.done).length;
  return (
    <Card span={6}>
      <CardHeader
        title={goal.title}
        meta={goal.items.length ? `${done} de ${goal.items.length}` : p === 1 ? "feita" : "por fazer"}
        action={
          <IconButton
            icon={Trash2}
            label="Apagar goal"
            onClick={() => {
              actions().remove("goals", goal.id);
              toast("Goal apagada");
            }}
          />
        }
      />
      <ProgressBar value={p} />
      <div className="list" style={{ marginTop: 12 }}>
        {goal.items.length === 0 && (
          <div className="item">
            <Check checked={goal.done} onChange={() => actions().update("goals", goal.id, { done: !goal.done })} label={`Marcar ${goal.title}`} />
            <div className="txt">
              <span className="t">Marcar como feita</span>
            </div>
          </div>
        )}
        {goal.items.map((i) => (
          <div className={`item ${i.done ? "done" : ""}`} key={i.id}>
            <Check checked={i.done} onChange={() => actions().toggleGoalItem(goal.id, i.id)} label={`Marcar ${i.title}`} />
            <div className="txt">
              <span className="t">{i.title}</span>
            </div>
            <button type="button" className="icon-btn row-actions" style={{ boxShadow: "none" }} aria-label={`Remover ${i.title}`} onClick={() => actions().removeGoalItem(goal.id, i.id)}>
              <X className="size-4" strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
      <form
        style={{ display: "flex", gap: 8, marginTop: 12 }}
        onSubmit={(e) => {
          e.preventDefault();
          if (!item.trim()) return;
          actions().addGoalItem(goal.id, item.trim());
          setItem("");
        }}
      >
        <input className="input" value={item} onChange={(e) => setItem(e.target.value)} placeholder="Novo passo" />
        <Btn type="submit">Adicionar</Btn>
      </form>
    </Card>
  );
}

export default function GoalsPage() {
  const goals = useApp((s) => s.goals);
  const [period, setPeriod] = useState<Goal["period"]>("mes");
  const [key, setKey] = useState(() => periodKeyFor("mes", new Date()));
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const list = goals.filter((g) => g.period === period && g.periodKey === key);
  const avg = list.length ? list.reduce((s, g) => s + goalProgress(g), 0) / list.length : 0;

  return (
    <>
      <PageHead
        title="Goals"
        soft={label(period, key)}
        right={
          <>
            <Seg
              value={period}
              onChange={(p) => {
                setPeriod(p);
                setKey(periodKeyFor(p, new Date()));
              }}
              options={[
                { value: "mes", label: "Mês" },
                { value: "ano", label: "Ano" },
              ]}
            />
            <IconButton icon={ChevronLeft} label="Anterior" onClick={() => setKey(shift(period, key, -1))} />
            <IconButton icon={ChevronRight} label="Seguinte" onClick={() => setKey(shift(period, key, 1))} />
            <Btn variant="primary" onClick={() => setCreating(true)}>
              <Plus className="size-4" strokeWidth={1.5} /> Nova goal
            </Btn>
          </>
        }
      />
      <div className="mc-grid">
        {list.length === 0 ? (
          <Card span={12}>
            <EmptyState title={`Sem goals para ${label(period, key)}`} hint="Divide cada goal em passos para veres o progresso" action={<Btn onClick={() => setCreating(true)}>Nova goal</Btn>} />
          </Card>
        ) : (
          <>
            <Card span={12}>
              <CardHeader title="Progresso" meta={`${Math.round(avg * 100)}% · ${list.length} goals`} />
              <ProgressBar value={avg} />
            </Card>
            {list.map((g) => (
              <GoalCard key={g.id} goal={g} />
            ))}
          </>
        )}
      </div>
      <FormDialog open={creating} onOpenChange={setCreating} title={`Nova goal · ${label(period, key)}`}>
        <form
          style={formStyle}
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return toast.error("Escreve a goal");
            actions().add("goals", { period, periodKey: key, title: title.trim(), done: false, items: [] });
            setTitle("");
            setCreating(false);
          }}
        >
          <Field label="Goal">
            <input className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Poupar 300 €" />
          </Field>
          <FormActions onCancel={() => setCreating(false)} submitLabel="Criar goal" />
        </form>
      </FormDialog>
    </>
  );
}
