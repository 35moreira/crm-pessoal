import { addDays, monthKey, startOfWeekKey, toDateKey, yearKey } from "./dates";
import { newId } from "./ids";
import { myEvents, mySchedule } from "./my-schedule";
import { emptyData, type AppData, type Weekday } from "./types";

/** Dados de exemplo relativos a hoje, para ver a app cheia. */
export function sampleData(now = new Date()): AppData {
  const today = toDateKey(now);
  const mon = startOfWeekKey(today);
  const c = now.toISOString();
  const b = () => ({ id: newId(), createdAt: c });
  const d = emptyData();

  // disciplinas, aulas e exames reais do 1.º semestre
  const school = mySchedule();
  d.subjects.push(...school.subjects);
  d.classSlots.push(...school.slots);
  d.tasks.push(...school.exams);
  d.events.push(...myEvents());
  const clp = school.subjects.find((x) => x.name === "Comunicar em Língua Portuguesa")!.id;

  const hm = (h: number, m = 0) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const h = now.getHours();
  const task = (title: string, area: "escola" | "clientes" | "pessoal", due?: string, dueTime?: string, extra = {}) =>
    d.tasks.push({ ...b(), title, area, due, dueTime, priority: "media", kind: "tarefa", done: false, ...extra });
  task("Enviar orçamento ao Rui", "clientes", today, hm(Math.max(h - 1, 0), 0), { priority: "alta" });
  task("Responder à Marta sobre o logótipo", "clientes", today, hm(Math.min(h + 1, 23), 0));
  task("Pagar a quota do ginásio", "pessoal", today, "21:00");
  task("Ligar à avó", "pessoal", today, undefined, { done: true, doneAt: c });
  task("Exportar o logótipo em SVG para a Marta", "clientes", today);
  task("Rever apontamentos de CLP", "escola", today, undefined, { subjectId: clp });
  task("Comprar presente para a mãe", "pessoal", addDays(today, 4));

  const tx = (type: "gasto" | "rendimento", amountCents: number, category: string, ago: number, note: string) =>
    d.transactions.push({ ...b(), type, amountCents, category, date: addDays(today, -ago), note });
  tx("gasto", 840, "Comida", 0, "Almoço na cantina e lanche");
  tx("gasto", 3999, "Subscrições", 1, "Adobe (estudante)");
  tx("gasto", 2000, "Transporte", 2, "Passe");
  tx("gasto", 1550, "Lazer", 3, "Cinema");
  tx("gasto", 2490, "Escola", 4, "Livro de exercícios");
  tx("gasto", 1260, "Comida", 5, "Supermercado");
  tx("rendimento", 45000, "Clientes", 6, "Studio Norte · site");
  tx("rendimento", 6000, "Mesada", 1, "Mesada");
  // meses anteriores, para o gráfico de saldo
  for (let m = 1; m <= 5; m++) {
    tx("rendimento", 40000 + m * 3000, "Clientes", m * 30 + 3, "Trabalho de cliente");
    tx("gasto", 18000 + m * 2500, "Comida", m * 30 + 5, "Despesas do mês");
  }

  const inv = (client: string, description: string, amountCents: number, dueIn: number) =>
    d.invoices.push({ ...b(), client, description, amountCents, dueDate: addDays(today, dueIn), status: "pendente" });
  inv("Studio Norte", "Identidade visual", 37000, -4);
  inv("Padaria Lima", "Logótipo e cartões", 28000, 6);

  const habit = (name: string, weekdays: Weekday[], streak: number, doneToday: boolean) => {
    const hb = { ...b(), name, weekdays };
    d.habits.push(hb);
    for (let i = doneToday ? 0 : 1; i <= streak + 30; i++) {
      const k = addDays(today, -i);
      if (i <= streak || i % 3 !== 0) d.habitLogs.push({ habitId: hb.id, date: k });
    }
  };
  habit("Ler 20 min", [0, 1, 2, 3, 4, 5, 6], 12, true);
  habit("Beber 2 L de água", [0, 1, 2, 3, 4, 5, 6], 5, true);
  habit("Ginásio", [0, 2, 4], 3, false);
  habit("Estudar 1 h", [0, 1, 2, 3, 4], 8, false);

  const item = (title: string, done: boolean) => ({ id: newId(), title, done });
  d.goals.push(
    { ...b(), period: "mes", periodKey: monthKey(now), title: "Fechar 3 clientes", done: false, items: [item("Studio Norte", true), item("Padaria Lima", true), item("Terceiro cliente", false)] },
    { ...b(), period: "mes", periodKey: monthKey(now), title: "Ler 2 livros", done: false, items: [item("Livro 1", true), item("Livro 2", false)] },
    { ...b(), period: "ano", periodKey: yearKey(now), title: "Média de 16 no secundário", done: false, items: [item("1.º período", true), item("2.º período", false), item("3.º período", false)] },
    { ...b(), period: "ano", periodKey: yearKey(now), title: "Poupar 2000 €", done: false, items: [item("500 €", true), item("1000 €", true), item("1500 €", false), item("2000 €", false)] },
  );

  d.events.push(
    { ...b(), title: "Jantar de aniversário do Tiago", date: addDays(today, 3), time: "20:00" },
    { ...b(), title: "Reunião com a Padaria Lima", date: addDays(mon, 7), time: "17:30" },
  );

  const p = (text: string) => ({ type: "paragraph", content: [{ type: "text", text, styles: {} }] });
  const ideias = { ...b(), title: "Ideias de projetos", content: [p("Portefólio novo com os trabalhos de clientes."), p("App de horários para a turma.")], updatedAt: c };
  d.notes.push(ideias, {
    ...b(),
    parentId: ideias.id,
    title: "Portefólio",
    content: [p("Secções: sobre, trabalhos, contacto.")],
    updatedAt: c,
  });
  d.categories.push("Clientes", "Mesada");
  return d;
}
