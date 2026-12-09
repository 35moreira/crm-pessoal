import { addDays, monthKey, startOfWeekKey, toDateKey, yearKey } from "./dates";
import { newId } from "./ids";
import { emptyData, type AppData, type Weekday } from "./types";

/** Dados de exemplo relativos a hoje, para ver a app cheia. */
export function sampleData(now = new Date()): AppData {
  const today = toDateKey(now);
  const mon = startOfWeekKey(today);
  const c = now.toISOString();
  const b = () => ({ id: newId(), createdAt: c });
  const d = emptyData();

  const subj = (name: string, color: string, teacher: string) => {
    const s = { ...b(), name, color, teacher };
    d.subjects.push(s);
    return s.id;
  };
  const mat = subj("Matemática A", "#FFE171", "Prof.ª Helena Costa");
  const por = subj("Português", "#D7E1FE", "Prof. Rui Alves");
  const fq = subj("Física e Química", "#FF7162", "Prof.ª Ana Dias");
  const his = subj("História", "#FFC46B", "Prof. João Matos");
  const ing = subj("Inglês", "#C9E8D2", "Prof.ª Sara Lopes");

  const slot = (subjectId: string, weekday: Weekday, start: string, end: string, room: string) =>
    d.classSlots.push({ ...b(), subjectId, weekday, start, end, room });
  for (const w of [0, 2, 4] as Weekday[]) slot(mat, w, "10:05", "11:35", "2.14");
  for (const w of [0, 1, 2, 3, 4] as Weekday[]) slot(por, w, "11:50", "13:20", "1.08");
  for (const w of [1, 3] as Weekday[]) slot(fq, w, "08:30", "10:00", "Lab 2");
  for (const w of [1, 4] as Weekday[]) slot(his, w, "14:30", "16:00", "3.02");
  for (const w of [0, 2] as Weekday[]) slot(ing, w, "08:30", "10:00", "2.05");

  const hm = (h: number, m = 0) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const h = now.getHours();
  const task = (title: string, area: "escola" | "clientes" | "pessoal", due?: string, dueTime?: string, extra = {}) =>
    d.tasks.push({ ...b(), title, area, due, dueTime, priority: "media", kind: "tarefa", done: false, ...extra });
  task("Enviar orçamento ao Rui", "clientes", today, hm(Math.max(h - 1, 0), 0), { priority: "alta" });
  task("Responder à Marta sobre o logótipo", "clientes", today, hm(Math.min(h + 1, 23), 0));
  task("Pagar a quota do ginásio", "pessoal", today, "21:00");
  task("Ligar à avó", "pessoal", today, undefined, { done: true, doneAt: c });
  task("Exportar o logótipo em SVG para a Marta", "clientes", today);
  task("Rever apontamentos de Português", "escola", today, undefined, { subjectId: por });
  task("Teste de Física e Química", "escola", addDays(today, 2), "08:30", { kind: "teste", subjectId: fq, priority: "alta" });
  task("Trabalho de História", "escola", addDays(today, 5), "23:59", { kind: "trabalho", subjectId: his });
  task("Teste de Matemática A", "escola", addDays(today, 9), "10:05", { kind: "teste", subjectId: mat });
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
