"use client";

import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { BigNumber, Card, CardHeader, Check, Dot, EmptyState, GradientCard, IconButton, ListItem, ProgressBar, StatusPill } from "@/components/kit";
import { DueBadge } from "@/features/tasks/due-badge";
import { taskDot } from "@/features/tasks/task-row";
import { eventEnd, eventNowAndNext } from "@/lib/agenda";
import { addDays, daysBetween, fromDateKey, minutesToTime, monthKey, shiftMonth, timeToMinutes, toDateKey, toTime, yearKey } from "@/lib/dates";
import { monthTotals, pendingInvoices } from "@/lib/finance";
import { goalProgress } from "@/lib/goals";
import { isDue, streaks } from "@/lib/habits";
import { formatEUR } from "@/lib/money";
import { blocksToText } from "@/lib/notes";
import { quoteOfDay } from "@/lib/quotes";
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
  const router = useRouter();
  const today = toDateKey(now);
  const s = {
    events: useApp((x) => x.events),
    tasks: useApp((x) => x.tasks),
    tx: useApp((x) => x.transactions),
    invoices: useApp((x) => x.invoices),
    habits: useApp((x) => x.habits),
    logs: useApp((x) => x.habitLogs),
    goals: useApp((x) => x.goals),
    notes: useApp((x) => x.notes),
  };

  const { current, next } = eventNowAndNext(s.events, now);
  const laterToday = s.events.filter((e) => e.date === today && e.time && timeToMinutes(e.time) > now.getHours() * 60 + now.getMinutes()).length;
  const b = bucketTasks(s.tasks, now);
  const reminders = [...b.overdue, ...b.today.filter((t) => t.dueTime)];
  const doneToday = s.tasks.filter((t) => t.done && t.doneAt && toDateKey(new Date(t.doneAt)) === today);
  // atividade: hábitos cumpridos + tarefas feitas, por dia, nos últimos 7 dias
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const habits = s.logs.filter((l) => l.date === date && !l.rest).length;
    const tasks = s.tasks.filter((t) => t.done && t.doneAt && toDateKey(new Date(t.doneAt)) === date).length;
    return { date, n: habits + tasks };
  });
  const weekMax = Math.max(1, ...week.map((d) => d.n));
  const recentNotes = [...s.notes].sort((a, c) => c.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);
  const noteWhen = (iso: string) => {
    const n = daysBetween(toDateKey(new Date(iso)), today);
    return n === 0 ? "hoje" : n === 1 ? "ontem" : n < 7 ? `há ${n} dias` : new Date(iso).toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit" });
  };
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
            {open("/calendario", "Abrir calendário")}
          </div>
          {current ? (
            <>
              <div className="subject">{current.title}</div>
              <div className="where">até às {current.endTime ?? minutesToTime(eventEnd(current))}</div>
              {(() => {
                const st = timeToMinutes(current.time!);
                const en = eventEnd(current);
                const pct = ((nowMin - st) / (en - st)) * 100;
                return (
                  <div className="ruler" aria-label={`${nowMin - st} de ${en - st} minutos`}>
                    <div className="track">
                      <i style={{ width: `${pct}%` }} />
                      <b style={{ left: `${pct}%` }} />
                    </div>
                    <div className="marks">
                      <span>{current.time}</span>
                      <strong>faltam {en - nowMin} min</strong>
                      <span>{minutesToTime(en)}</span>
                    </div>
                  </div>
                );
              })()}
            </>
          ) : (
            <>
              <div className="subject">Livre</div>
              <div className="where">
                {s.events.length === 0 ? "Adiciona eventos ao calendário" : laterToday ? `Mais ${laterToday} ${laterToday === 1 ? "coisa" : "coisas"} hoje` : "Nada mais no calendário hoje"}
              </div>
            </>
          )}
          {next && (
            <div className="next" style={{ marginTop: 32 }}>
              <Dot tone="blue" />
              <div>
                <div className="k">{next.date === today ? "A seguir" : daysBetween(today, next.date) === 1 ? "Amanhã" : WEEKDAY[fromDateKey(next.date).getDay()]}</div>
                <div className="v">{next.title}</div>
              </div>
              <span className="time">{next.endTime ? `${next.time} – ${next.endTime}` : next.time}</span>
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
          <CardHeader title="Atividade" meta="7 dias" action={open("/habitos", "Abrir hábitos")} />
          <div className="activity" role="img" aria-label={week.map((d) => `${WEEKDAY[fromDateKey(d.date).getDay()]}: ${d.n}`).join(", ")}>
            {week.map((d) => (
              <div key={d.date} className={d.date === today ? "today" : undefined}>
                <b>
                  <i className={d.n ? undefined : "zero"} style={d.n ? { height: `${Math.max(8, (d.n / weekMax) * 100)}%` } : undefined} />
                </b>
                <span>{WEEKDAY[fromDateKey(d.date).getDay()][0]}</span>
              </div>
            ))}
          </div>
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
          <CardHeader title="Notas" meta={`${s.notes.length}`} action={open("/notas", "Abrir notas")} />
          {recentNotes.length === 0 ? (
            <EmptyState title="Sem notas" hint="Escreve a primeira em Notas" />
          ) : (
            <div className="list">
              {recentNotes.map((n) => {
                const text = blocksToText(n.content).trim();
                return (
                  <ListItem
                    key={n.id}
                    title={n.title || "Sem título"}
                    sub={text ? (text.length > 80 ? `${text.slice(0, 80)}…` : text) : undefined}
                    end={<span className="end">{noteWhen(n.updatedAt)}</span>}
                    onClick={() => router.push(`/notas?id=${n.id}`)}
                  />
                );
              })}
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
        {(() => {
          const q = quoteOfDay(today);
          return (
            <Card span={12} className="quote">
              <figure>
                <blockquote>“{q.text}”</blockquote>
                <figcaption>{q.author}</figcaption>
              </figure>
            </Card>
          );
        })()}
      </div>
    </>
  );
}
