"use client";

import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { BigNumber, Card, CardHeader, Check, Dot, EmptyState, GradientCard, IconButton, ListItem, ProgressBar, StatusPill } from "@/components/kit";
import { DueBadge } from "@/features/tasks/due-badge";
import { TaskDialog } from "@/features/tasks/task-form";
import { taskDot } from "@/features/tasks/task-row";
import { addDays, daysBetween, fromDateKey, monthKey, shiftMonth, timeToMinutes, toDateKey, toTime, yearKey } from "@/lib/dates";
import { monthTotals, pendingInvoices } from "@/lib/finance";
import { goalProgress } from "@/lib/goals";
import { isDue, streaks } from "@/lib/habits";
import { formatEUR } from "@/lib/money";
import { currentAndNext } from "@/lib/school";
import { bucketTasks } from "@/lib/tasks";
import { useNow } from "@/lib/use-now";
import type { Goal } from "@/lib/types";
import { actions, useApp } from "@/store";

const WEEKDAY = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const open = (href: string, label: string) => <IconButton icon={ArrowUpRight} label={label} href={href} />;
const signed = (c: number) => `${c >= 0 ? "+" : "−"}${formatEUR(Math.abs(c))}`;

function GoalRows({ goals }: { goals: Goal[] }) {
  return goals.map((g) => {
    const done = g.items.filter((i) => i.done).length;
    return (
      <div className="goal" key={g.id}>
        <div className="row">
          <span>{g.title}</span>
          <span className="frac">{g.items.length ? <>{done}<span className="lo">/{g.items.length}</span></> : g.done ? "feita" : "por fazer"}</span>
        </div>
        <ProgressBar value={goalProgress(g)} />
      </div>
    );
  });
}

export default function Inicio() {
  const now = useNow();
  const today = toDateKey(now);
  const [newTask, setNewTask] = useState(false);
  const s = {
    subjects: useApp((x) => x.subjects),
    slots: useApp((x) => x.classSlots),
    tasks: useApp((x) => x.tasks),
    tx: useApp((x) => x.transactions),
    invoices: useApp((x) => x.invoices),
    habits: useApp((x) => x.habits),
    logs: useApp((x) => x.habitLogs),
    goals: useApp((x) => x.goals),
  };

  const sub = (id?: string) => s.subjects.find((x) => x.id === id);
  const { current, next } = currentAndNext(s.slots, now);
  const b = bucketTasks(s.tasks, now);
  const reminders = [...b.overdue, ...b.today.filter((t) => t.dueTime)];
  const doneToday = s.tasks.filter((t) => t.done && t.doneAt && toDateKey(new Date(t.doneAt)) === today);
  const todayList = [...b.today.filter((t) => !t.dueTime), ...doneToday.filter((t) => !t.dueTime)];
  const horizon = addDays(today, 14);
  const deadlines = [
    ...s.tasks
      .filter((t) => !t.done && t.area === "escola" && t.kind !== "tarefa" && t.due && t.due >= today && t.due <= horizon)
      .map((t) => ({ id: t.id, title: t.title, sub: `${t.kind === "teste" ? "Teste" : "Trabalho"}${sub(t.subjectId) ? ` · ${sub(t.subjectId)!.name}` : ""}`, date: t.due!, tone: "blue" as const })),
    ...s.invoices
      .filter((i) => i.status === "pendente" && i.dueDate <= horizon)
      .map((i) => ({ id: i.id, title: `Fatura · ${i.client}`, sub: formatEUR(i.amountCents), date: i.dueDate, tone: i.dueDate < today ? ("red" as const) : ("yellow" as const) })),
  ].sort((a, c) => a.date.localeCompare(c.date));
  const month = monthKey(now);
  const cur = monthTotals(s.tx, month);
  const prev = monthTotals(s.tx, shiftMonth(month, -1));
  const pend = pendingInvoices(s.invoices, today);
  // em descanso hoje não aparece como por fazer
  const restToday = new Set(s.logs.filter((l) => l.date === today && l.rest).map((l) => l.habitId));
  const habitsToday = s.habits.filter((h) => isDue(h, today) && !restToday.has(h.id));
  const doneSet = new Set(s.logs.filter((l) => l.date === today && !l.rest).map((l) => l.habitId));
  const monthGoals = s.goals.filter((g) => g.period === "mes" && g.periodKey === month);
  const yearGoals = s.goals.filter((g) => g.period === "ano" && g.periodKey === yearKey(now));
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const spent = cur.incomeCents ? cur.expenseCents / cur.incomeCents : 0;

  return (
    <>
      <div className="head">
        <h1 className="page">
          {WEEKDAY[now.getDay()]},<span className="soft"> {now.getDate()} de {MONTHS[now.getMonth()]}</span>
        </h1>
        <div className="status-row">
          {doneToday.length > 0 && <StatusPill tone="done">{doneToday.length} {doneToday.length === 1 ? "feita" : "feitas"}</StatusPill>}
          {b.overdue.length > 0 && <StatusPill tone="late">{b.overdue.length} {b.overdue.length === 1 ? "atrasada" : "atrasadas"}</StatusPill>}
          <StatusPill tone="neutral">{b.today.length} por fazer</StatusPill>
        </div>
      </div>

      <div className="mc-grid">
        <GradientCard span={4}>
          <div className="card-head" style={{ marginBottom: 0 }}>
            <div className="left">
              <h2>Agora</h2>
              <span className="meta">{toTime(now)}</span>
            </div>
            {open("/escola", "Abrir horário")}
          </div>
          {current ? (
            <>
              <div className="subject">{sub(current.subjectId)?.name ?? "Aula"}</div>
              <div className="where">{[current.room && `Sala ${current.room}`, sub(current.subjectId)?.teacher].filter(Boolean).join(" · ")}</div>
              {(() => {
                const st = timeToMinutes(current.start);
                const en = timeToMinutes(current.end);
                const pct = ((nowMin - st) / (en - st)) * 100;
                return (
                  <div className="ruler" aria-label={`${nowMin - st} de ${en - st} minutos`}>
                    <div className="track">
                      <i style={{ width: `${pct}%` }} />
                      <b style={{ left: `${pct}%` }} />
                    </div>
                    <div className="marks">
                      <span>{current.start}</span>
                      <strong>faltam {en - nowMin} min</strong>
                      <span>{current.end}</span>
                    </div>
                  </div>
                );
              })()}
            </>
          ) : (
            <>
              <div className="subject">Sem aula</div>
              <div className="where">{s.slots.length ? "Tempo livre agora" : "Adiciona o teu horário no ISTEC"}</div>
            </>
          )}
          {next && (
            <div className="next" style={{ marginTop: 32 }}>
              <Dot tone="blue" />
              <div>
                <div className="k">{next.date === today ? "A seguir" : daysBetween(today, next.date) === 1 ? "Amanhã" : WEEKDAY[fromDateKey(next.date).getDay()]}</div>
                <div className="v">
                  {sub(next.slot.subjectId)?.name}
                  {next.slot.room ? ` · Sala ${next.slot.room}` : ""}
                </div>
              </div>
              <span className="time">
                {next.slot.start} – {next.slot.end}
              </span>
            </div>
          )}
        </GradientCard>

        <Card span={4}>
          <CardHeader title="Lembretes" meta={`${reminders.length} hoje`} action={open("/tarefas", "Abrir tarefas")} />
          {reminders.length === 0 ? (
            <EmptyState title="Sem lembretes" hint="Dá uma hora a uma tarefa para ela aparecer aqui" />
          ) : (
            <div className="list">
              {reminders.slice(0, 5).map((t) => (
                <ListItem key={t.id} dot={taskDot(t, now)} title={t.title} sub={t.dueTime ? `até às ${t.dueTime}` : "sem hora"} end={<DueBadge task={t} now={now} />} />
              ))}
            </div>
          )}
        </Card>

        <Card span={4}>
          <CardHeader title="Próximos prazos" meta="14 dias" action={open("/calendario", "Abrir calendário")} />
          {deadlines.length === 0 ? (
            <EmptyState title="Nada nos próximos 14 dias" />
          ) : (
            <div className="list">
              {deadlines.slice(0, 5).map((d) => {
                const n = daysBetween(today, d.date);
                return (
                  <ListItem
                    key={d.id}
                    dot={d.tone}
                    title={d.title}
                    sub={d.sub}
                    end={<span className={`end ${n <= 2 ? "now" : ""}`}>{n < 0 ? `há ${-n} dias` : n === 0 ? "hoje" : n === 1 ? "amanhã" : `${n} dias`}</span>}
                  />
                );
              })}
            </div>
          )}
        </Card>

        <Card span={8}>
          <CardHeader title="Este mês" meta={MONTHS[now.getMonth()]} action={open("/financas", "Abrir finanças")} />
          <div className="money">
            <div>
              <BigNumber value={cur.incomeCents} size="xl" />
              <div className="label">Rendimentos</div>
              <div className="delta">{signed(cur.incomeCents - prev.incomeCents)} face a {MONTHS[(now.getMonth() + 11) % 12]}</div>
            </div>
            <div>
              <BigNumber value={cur.expenseCents} size="xl" />
              <div className="label">Gastos</div>
              <div className="delta">{signed(cur.expenseCents - prev.expenseCents)} face a {MONTHS[(now.getMonth() + 11) % 12]}</div>
            </div>
            <div>
              <BigNumber value={pend.totalCents} size="xl" />
              <div className="label">Faturas por receber</div>
              <div className="delta" style={pend.overdueCount ? { color: "var(--red-ink)" } : undefined}>
                {pend.list.length} {pend.list.length === 1 ? "fatura" : "faturas"}{pend.overdueCount ? ` · ${pend.overdueCount} atrasada${pend.overdueCount > 1 ? "s" : ""}` : ""}
              </div>
            </div>
          </div>
          {cur.incomeCents > 0 && (
            <div className="spend">
              <div className="row">
                <span>Gastaste {Math.round(spent * 100)}% do que recebeste</span>
                <span className="frac">
                  {formatEUR(cur.expenseCents).replace(" €", "")} <span className="lo">de {formatEUR(cur.incomeCents)}</span>
                </span>
              </div>
              <ProgressBar value={spent} />
            </div>
          )}
        </Card>

        <Card span={4}>
          <CardHeader title="Hábitos de hoje" meta={`${habitsToday.filter((h) => doneSet.has(h.id)).length} de ${habitsToday.length}`} action={open("/habitos", "Abrir hábitos")} />
          {habitsToday.length === 0 ? (
            <EmptyState title="Nenhum hábito hoje" />
          ) : (
            <div className="list">
              {habitsToday.map((h) => (
                <ListItem
                  key={h.id}
                  lead={<Check checked={doneSet.has(h.id)} onChange={() => actions().toggleHabit(h.id, today)} label={`Marcar ${h.name}`} />}
                  title={h.name}
                  end={<span className="end">{streaks(h, s.logs, today).current} dias seguidos</span>}
                />
              ))}
            </div>
          )}
        </Card>

        <Card span={7}>
          <CardHeader title="Tarefas de hoje" meta={`${todayList.length}`} action={<IconButton icon={Plus} label="Nova tarefa" onClick={() => setNewTask(true)} />} />
          {todayList.length === 0 ? (
            <EmptyState title="Nada para hoje" action={<button type="button" className="btn btn-ghost" onClick={() => setNewTask(true)}>Nova tarefa</button>} />
          ) : (
            <div className="list">
              {todayList.map((t) => (
                <ListItem
                  key={t.id}
                  lead={<Check checked={t.done} onChange={() => actions().toggleTask(t.id)} label={`Marcar ${t.title}`} />}
                  title={t.title}
                  done={t.done}
                  end={t.done ? <StatusPill tone="done">Feito</StatusPill> : t.priority === "alta" ? <StatusPill tone="late">Prioridade</StatusPill> : undefined}
                />
              ))}
            </div>
          )}
        </Card>

        <Card span={5}>
          <CardHeader title="Goals" action={open("/goals", "Abrir goals")} />
          {monthGoals.length + yearGoals.length === 0 ? (
            <EmptyState title="Sem goals" hint="Define goals para o mês e para o ano" />
          ) : (
            <>
              {monthGoals.length > 0 && <div className="group-label">{MONTHS[now.getMonth()][0].toUpperCase() + MONTHS[now.getMonth()].slice(1)}</div>}
              <GoalRows goals={monthGoals} />
              {yearGoals.length > 0 && (
                <div className="group-label" style={{ marginTop: 12 }}>
                  {yearKey(now)}
                </div>
              )}
              <GoalRows goals={yearGoals} />
            </>
          )}
        </Card>
      </div>
      <TaskDialog open={newTask} onOpenChange={setNewTask} preset={{ due: today }} />
    </>
  );
}
