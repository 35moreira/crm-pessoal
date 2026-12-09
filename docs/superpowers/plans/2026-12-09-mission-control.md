# Mission Control pessoal — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web local (Next.js) que junta escola, finanças, tarefas com lembretes, hábitos, goals, calendário e notas em blocos, com um painel inicial "mission control".

**Architecture:** Next.js App Router com todas as páginas como client components. Um único store Zustand persistido em IndexedDB guarda todos os dados. A lógica de domínio fica em funções puras em `src/lib/*`, testadas com Vitest. As páginas só leem o store e chamam essas funções.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind 4, shadcn (lucide, cmdk, sonner), Zustand e `idb-keyval`, `date-fns` (locale `pt`), Recharts, BlockNote (`@blocknote/core`, `@blocknote/react`, `@blocknote/shadcn`), Vitest com `fake-indexeddb`.

**Spec:** `docs/superpowers/specs/2026-12-09-mission-control-design.md`

## Global Constraints

- Raiz do projeto: `/Users/moreira/Desktop/CODE/crm-idea`. Correr todos os comandos aí.
- Sem login, sem servidor, sem Supabase, sem deploy, sem notificações do sistema.
- Interface em pt-PT. Moeda EUR, formatada com `Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' })`. Semana começa à segunda-feira.
- Valores em dinheiro guardados como cêntimos inteiros (`amountCents: number`), nunca como floats.
- Datas guardadas como chaves locais `YYYY-MM-DD` e horas como `HH:mm`. Não usar ISO em UTC para datas do dia.
- Visual: seguir a secção "Linguagem visual" do spec (referência Lendora em `docs/referencia/lendora/`). Usar só os tokens e os componentes de `src/components/kit/`. Não inventar outro tema.
- Código e identificadores em inglês. Texto visível em pt-PT.
- Cada commit termina com a linha `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Verificação de cada tarefa: `npx vitest run`, `npm run lint` e `npm run build` sem erros.

## Review Focus

1. **Arranque antes de os dados carregarem:** o IndexedDB é assíncrono. O primeiro render não pode gravar um estado vazio por cima dos dados guardados, e a UI mostra um estado de carregamento até `hasHydrated`. Teste na Task 2.
2. **Importar um JSON inválido ou de outra app:** tem de ser rejeitado com uma mensagem, sem apagar os dados atuais. Teste na Task 2.
3. **Fatura marcada como paga duas vezes, ou desmarcada:** só existe um rendimento ligado à fatura. Desmarcar remove esse rendimento. Teste na Task 5.
4. **Sequência de hábitos com o dia de hoje por fazer, ou com dias não aplicáveis:** hoje por marcar não quebra a sequência, e os dias fora de `weekdays` são ignorados. Teste na Task 6.
5. **Aula exatamente à hora de fim, ao fim de semana ou depois da última aula:** "agora" fica vazio e "a seguir" passa para a primeira aula do próximo dia com aulas. Teste na Task 4.

---

## Estrutura de ficheiros

```
src/lib/types.ts        entidades e AppData
src/lib/ids.ts          newId()
src/lib/dates.ts        chaves de data e hora, semana a começar à segunda
src/lib/money.ts        formatEUR(), parseEUR()
src/lib/backup.ts       exportar e importar
src/lib/tasks.ts        grupos de tarefas, tempo restante, adiar
src/lib/school.ts       aula atual e seguinte
src/lib/finance.ts      totais do mês, por categoria, pagar fatura
src/lib/habits.ts       se o hábito se aplica a um dia, sequências
src/lib/goals.ts        progresso, chave do período
src/lib/calendar.ts     itens de calendário num intervalo
src/lib/notes.ts        texto das notas, pesquisa, árvore
src/store/storage.ts    StateStorage sobre idb-keyval
src/store/app-store.ts  store Zustand, CRUD genérico e ações de domínio
src/components/app-shell.tsx, hydration-gate.tsx, command-palette.tsx
src/app/<rota>/page.tsx em: / escola financas tarefas habitos goals calendario notas definicoes
src/features/<área>/*.tsx  componentes de cada secção
tests/*.test.ts         um ficheiro por módulo de lib e um para o store
```

---

### Task 1: Scaffold, tema Lendora e navegação no topo

**Files:**
- Create: o projeto Next.js na raiz, `vitest.config.ts`, `src/components/app-shell.tsx`, `src/components/kit/{big-number,status-pill,dot,gradient-card,icon-button,card-header,list-item,progress-bar,empty-state}.tsx`, e `src/app/<rota>/page.tsx` para as 9 rotas
- Modify: `src/app/globals.css` (tokens)
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Produces: `<AppShell>{children}</AppShell>` com links para `/`, `/escola`, `/financas`, `/tarefas`, `/habitos`, `/goals`, `/calendario`, `/notas`, `/definicoes`, com as etiquetas Início, Escola, Finanças, Tarefas, Hábitos, Goals, Calendário, Notas, Definições. As pílulas ficam no topo; a ativa é branca com sombra. À direita há uma pílula preta "Pesquisar ⌘K".
- Produces (kit):
  - `<BigNumber value: number; format?: 'eur'|'int'; denominator?: number; size?: 'm'|'l'|'xl' />`: a parte inteira em `--ink` e o resto em `--ink-faint`, peso 300.
  - `<StatusPill tone: 'done'|'late'|'neutral'|'info'>{label}</StatusPill>`
  - `<Dot tone: 'yellow'|'red'|'blue'|'muted' />`
  - `<GradientCard>` (só para o "Agora")
  - `<IconButton icon label />`
  - `<CardHeader title meta? action? />`: título 16/500, meta em `--ink-3` e um `IconButton` à direita.
  - `<ListItem dot? title sub? end? />`: linha de 48 px com hover `--raised`.
  - `<ProgressBar value />`: 6 px, laranja→amarelo sobre `--track`.
  - `<EmptyState title hint action? />`

- [ ] **Step 1: Scaffold.** `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes`. A pasta `docs/` é permitida pelo create-next-app. Depois `git init`.
- [ ] **Step 2: Dependências.**
  `npm i zustand idb-keyval date-fns recharts @blocknote/core @blocknote/react @blocknote/shadcn lucide-react framer-motion`
  `npm i -D vitest fake-indexeddb`
  `npx shadcn@latest init -d`, seguido de `npx shadcn@latest add button card input label textarea dialog sheet select tabs checkbox badge progress dropdown-menu popover command sonner separator scroll-area tooltip alert-dialog`
- [ ] **Step 3: Vitest.** Em `vitest.config.ts`: `environment: 'node'`, `include: ['tests/**/*.test.ts']`, alias `@` para `./src`. Adicionar `"test": "vitest run"` ao `package.json`. Criar `tests/smoke.test.ts` com `expect(1).toBe(1)`.
- [ ] **Step 4: Tema e layout.**
  - Em `globals.css`, criar os tokens da secção "Linguagem visual" do spec: `--bg #FBFAF7`, `--surface #FFFFFF`, `--raised #F5F3EE`, `--track #EFECE5`, `--line rgba(34,37,39,.07)`, `--line-strong rgba(34,37,39,.14)`, `--ink #222527`, `--ink-2 #5D6063`, `--ink-3 #76797C`, `--ink-faint #939597`, `--yellow #FFE171`, `--red #FF7162`, `--red-ink #C2402F`, `--blue #D7E1FE`, `--orange #FFC46B`, os raios (`24/16/12/10`), as duas sombras e `--ease cubic-bezier(.22,1,.36,1)`.
  - Mapear as variáveis do shadcn para esses tokens: `--background` → `--bg`, `--card` → `--surface`, `--foreground` e `--primary` → `--ink`, `--muted-foreground` → `--ink-3`, `--accent` → `--yellow`, `--destructive` → `--red`, `--secondary` → `--blue`, `--border` → `--line`, `--ring` → `--ink`, `--radius 1.5rem`.
  - Globais: `font-variant-numeric: tabular-nums`, `:focus-visible` com contorno de 2 px em `--ink`, `::selection` amarelo, e `prefers-reduced-motion` a trocar a entrada por um fade.
  - Carregar a Urbanist (300, 400 e 500) com `next/font/google` como `--font-sans`.
  - `layout.tsx` com `lang="pt-PT"`, `<AppShell>` e `<Toaster />` (sonner).
  - Criar os componentes do kit, a seguir a `docs/visual/depois.html` e `docs/visual/financas.html`.
  - Cada página fica temporariamente com o título da secção num `<h1>`, em Light de 40 px com tracking -0.02em.
- [ ] **Step 5: Verificar.** `npm test` passa. `npm run build` passa. `npm run dev`: as 9 rotas abrem pela navegação; a Urbanist e o fundo creme aparecem.
- [ ] **Step 6: Commit.** `chore: scaffold app com tema Lendora e navegação`

---

### Task 2: Tipos, store persistido, export/import e Definições

**Files:**
- Create: `src/lib/types.ts`, `ids.ts`, `dates.ts`, `money.ts`, `backup.ts`, `src/store/storage.ts`, `app-store.ts`, `src/components/hydration-gate.tsx`, `src/app/definicoes/page.tsx`
- Test: `tests/backup.test.ts`, `tests/store.test.ts`, `tests/money.test.ts`

**Interfaces:**
- Produces, em `types.ts`:
  ```ts
  type ID = string; type DateKey = string /* YYYY-MM-DD */; type Time = string /* HH:mm */
  type Weekday = 0|1|2|3|4|5|6 // 0 = segunda … 6 = domingo
  interface Base { id: ID; createdAt: string }
  interface Subject extends Base { name: string; color: string; teacher?: string }
  interface ClassSlot extends Base { subjectId: ID; weekday: Weekday; start: Time; end: Time; room?: string }
  type Area = 'escola'|'clientes'|'pessoal'; type Priority = 'baixa'|'media'|'alta'
  interface Task extends Base { title: string; due?: DateKey; dueTime?: Time; priority: Priority; area: Area; subjectId?: ID; kind: 'tarefa'|'teste'|'trabalho'; done: boolean; doneAt?: string }
  interface Transaction extends Base { type: 'gasto'|'rendimento'; amountCents: number; category: string; date: DateKey; note?: string; invoiceId?: ID }
  interface Invoice extends Base { client: string; description: string; amountCents: number; dueDate: DateKey; status: 'pendente'|'paga'; paidAt?: DateKey }
  interface Habit extends Base { name: string; weekdays: Weekday[] }
  interface HabitLog { habitId: ID; date: DateKey }
  interface GoalItem { id: ID; title: string; done: boolean }
  interface Goal extends Base { period: 'mes'|'ano'; periodKey: string /* YYYY-MM | YYYY */; title: string; done: boolean; items: GoalItem[] }
  interface CalEvent extends Base { title: string; date: DateKey; time?: Time }
  interface NotePage extends Base { parentId?: ID; title: string; content: unknown[] /* blocos BlockNote */; updatedAt: string }
  interface AppData { subjects: Subject[]; classSlots: ClassSlot[]; tasks: Task[]; transactions: Transaction[]; invoices: Invoice[]; habits: Habit[]; habitLogs: HabitLog[]; goals: Goal[]; events: CalEvent[]; notes: NotePage[]; categories: string[] }
  type Collection = Exclude<keyof AppData, 'habitLogs'|'categories'>
  const DEFAULT_CATEGORIES = ['Comida','Transporte','Escola','Lazer','Subscrições','Outros']
  const emptyData = (): AppData
  ```
- `dates.ts`: `toDateKey(d: Date): DateKey`, `fromDateKey(k): Date` (meia-noite local), `weekdayOf(d: Date): Weekday`, `timeToMinutes(t: Time): number`, `monthKey(d): string`, `yearKey(d): string`
- `money.ts`: `formatEUR(cents: number): string`, `parseEUR(input: string): number | null` (aceita `12,5`, `12.50` e `€ 12,50`)
- `backup.ts`: `BACKUP_VERSION = 1`, `exportBackup(data: AppData): string` (JSON com `{ app: 'crm-idea', version, exportedAt, data }`), `parseBackup(json: string): AppData`, que lança `Error('Ficheiro inválido')` se o `app` ou a `version` não baterem certo ou se faltar alguma chave de `AppData`.
- `app-store.ts`: `useAppStore` com estado `AppData & { hasHydrated: boolean }` e as ações `add<C extends Collection>(c, item: Omit<AppData[C][number],'id'|'createdAt'>): ID`, `update(c, id, patch)`, `remove(c, id)`, `replaceAll(data: AppData)`, `resetAll()`. A persistência usa o nome `crm-idea` e `partialize`, que exclui `hasHydrated`. As ações de domínio entram nas tarefas seguintes, no mesmo ficheiro.
- `<HydrationGate>`: mostra "A carregar…" enquanto `hasHydrated` for falso. Envolve o conteúdo dentro do `AppShell`.

- [ ] **Step 1: Testes que falham.**
  - `money.test.ts`: `parseEUR('12,5') === 1250`, `parseEUR('abc') === null`, e `formatEUR(1250)` contém `12,50`.
  - `backup.test.ts`: o `parseBackup(exportBackup(d))` de um `d` com um item em cada coleção devolve um objeto igual a `d` (`toEqual`). `parseBackup('{}')` e `parseBackup('{"app":"outra","version":1,"data":{}}')` lançam `'Ficheiro inválido'`.
  - `store.test.ts` (com `import 'fake-indexeddb/auto'`): gravar estado com o store, criar um store novo e chamar `rehydrate()`; os dados persistem. **Review Focus 1:** quando já existem dados no IDB, um store acabado de criar não os apaga antes de acabar de hidratar. Por isso, expor uma fábrica `createAppStore()` para os testes.
- [ ] **Step 2:** `npx vitest run`: estes testes falham.
- [ ] **Step 3: Implementar** os módulos acima. Em `storage.ts`: `getItem`, `setItem` e `removeItem` com `get`, `set` e `del` do `idb-keyval`, via `createJSONStorage`. `onRehydrateStorage` põe `hasHydrated = true`.
- [ ] **Step 4: Página Definições.** "Exportar dados" descarrega `crm-idea-YYYY-MM-DD.json`. "Importar" lê o ficheiro, chama `parseBackup`, pede confirmação num `AlertDialog` e depois chama `replaceAll`; se der erro, mostra um toast e não mexe nos dados. "Apagar tudo" pede confirmação num `AlertDialog` e chama `resetAll`. Há também uma lista editável de `categories`.
- [ ] **Step 5:** `npx vitest run` passa. `npm run build` passa.
- [ ] **Step 6: Commit.** `feat: store persistido em IndexedDB com export e import`

---

### Task 3: Tarefas e lembretes

**Files:**
- Create: `src/lib/tasks.ts`, `src/features/tasks/task-form.tsx`, `task-list.tsx`, `due-badge.tsx`, `src/app/tarefas/page.tsx`
- Test: `tests/tasks.test.ts`

**Interfaces:**
- Consumes: `Task`, as funções de `dates.ts` e as ações do store `add`, `update` e `remove`.
- Produces:
  - `dueAt(t: Task): Date | null`. Com `dueTime`, é essa hora. Só com `due`, é às 23:59 desse dia. Sem `due`, é `null`.
  - `minutesLeft(t: Task, now: Date): number | null`
  - `bucketTasks(tasks: Task[], now: Date): { overdue: Task[]; today: Task[]; week: Task[]; later: Task[]; noDate: Task[]; done: Task[] }`. `week` vai até ao domingo da semana atual, excluindo hoje. Cada grupo vem ordenado por `dueAt` e depois por prioridade (`alta` primeiro).
  - `snooze(t: Task, by: '1h'|'amanha', now: Date): Pick<Task,'due'|'dueTime'>`. `1h` dá `now + 60 min`, arredondado ao minuto. `amanha` dá o dia seguinte, mantendo o `dueTime`.
  - `<DueBadge task now />`: mostra "faltam 40 min", "faltam 3 h" ou "amanhã 15:00", e a vermelho "atrasada 20 min". É reutilizado no painel.
- Store: `toggleTask(id)`, que alterna `done` e `doneAt`.

- [ ] **Step 1: Testes que falham.**
  - Uma tarefa com `due` igual a hoje e sem hora **não** está em `overdue` às 18:00 (fica em `today`). No dia seguinte, está em `overdue`.
  - Uma tarefa com `dueTime` igual a `15:00` está em `overdue` às 15:01, e `minutesLeft` às 14:20 é `40`.
  - Às 10:00 de uma segunda-feira, uma tarefa de domingo da mesma semana fica em `week` e uma da segunda-feira seguinte fica em `later`.
  - As tarefas com `done` só aparecem em `done`.
  - `snooze(t,'1h', 14:20)` dá o `dueTime` `15:20`. Um `snooze` às 23:30 passa para o dia seguinte às 00:30.
- [ ] **Step 2:** os testes falham.
- [ ] **Step 3: Implementar** `tasks.ts`.
- [ ] **Step 4:** os testes passam.
- [ ] **Step 5: UI.**
  - Página com separadores Hoje, Esta semana, Atrasadas e Feitas; Hoje inclui as atrasadas no topo.
  - O formulário tem título, data, hora opcional, prioridade, área, tipo e disciplina (esta só aparece quando a área é `escola`).
  - Cada linha tem uma checkbox, o `DueBadge` e um menu com Editar, Adiar 1 h, Adiar para amanhã e Apagar.
  - O `now` vem de um hook `useNow(intervalMs = 30000)` em `src/lib/use-now.ts`.
- [ ] **Step 6:** `npm run build` passa. No browser: criar uma tarefa para daqui a 2 minutos e ver o badge mudar para atrasada.
- [ ] **Step 7: Commit.** `feat: tarefas com lembretes por hora`

---

### Task 4: Escola

**Files:**
- Create: `src/lib/school.ts`, `src/features/school/timetable.tsx`, `subject-form.tsx`, `slot-form.tsx`, `deadlines.tsx`, `src/app/escola/page.tsx`
- Test: `tests/school.test.ts`

**Interfaces:**
- Produces: `currentAndNext(slots: ClassSlot[], now: Date): { current: ClassSlot | null; next: { slot: ClassSlot; date: DateKey } | null }`. Um slot está em curso quando `start <= agora < end`. O `next` procura até 7 dias para a frente.
- Consumes: `bucketTasks` e `DueBadge` da Task 3, para os prazos.

- [ ] **Step 1: Testes que falham.** Usar slots de segunda (08:30–10:00 e 10:15–11:45) e de quarta (09:00–10:30).
  - Segunda às 09:00: `current` é a primeira aula e `next` a segunda.
  - Segunda às 10:00: `current` é `null` (hora de fim exclusiva) e `next` é a das 10:15.
  - Segunda às 12:00: `next` é a de quarta, com a data de quarta.
  - Sábado: `next` é a de segunda seguinte.
  - Sem slots: os dois são `null`.
- [ ] **Step 2:** os testes falham. **Step 3:** implementar. **Step 4:** os testes passam.
- [ ] **Step 5: UI.**
  - Gestão de disciplinas: nome, cor (escolhida de 8 cores fixas) e professor.
  - Grelha de segunda a sexta, por hora, de 08:00 às 19:00. Os blocos usam a cor da disciplina, e clicar numa célula vazia cria um slot.
  - A secção "Testes e trabalhos" mostra as tarefas com `area: 'escola'` e `kind` `teste` ou `trabalho`, agrupadas por disciplina, com contagem em dias ("daqui a 3 dias"). O botão "Novo teste" ou "Novo trabalho" reutiliza o `task-form` com esses valores preenchidos.
- [ ] **Step 6:** build. **Step 7: Commit.** `feat: horário escolar e prazos`

---

### Task 5: Finanças e faturas

**Files:**
- Create: `src/lib/finance.ts`, `src/features/finance/transaction-form.tsx`, `transaction-list.tsx`, `category-chart.tsx`, `invoice-form.tsx`, `invoice-list.tsx`, `src/app/financas/page.tsx`
- Test: `tests/finance.test.ts`

**Interfaces:**
- Produces:
  - `monthTotals(tx: Transaction[], month: string): { incomeCents; expenseCents; balanceCents }`
  - `expensesByCategory(tx, month): { category: string; cents: number }[]`, ordenado por valor descendente
  - `pendingInvoices(inv: Invoice[], today: DateKey): { list: Invoice[]; totalCents; overdueCount }`
  - `incomeForInvoice(inv: Invoice, paidAt: DateKey): Omit<Transaction,'id'|'createdAt'>`, com a categoria `'Clientes'`, a nota `inv.client — inv.description` e o `invoiceId`.
- Store: `setInvoicePaid(id: ID, paid: boolean, today: DateKey)`. Quando passa a paga, cria o rendimento só se ainda não houver nenhum com esse `invoiceId`. Quando volta a pendente, remove o rendimento ligado. Apagar uma fatura também apaga o rendimento ligado.

- [ ] **Step 1: Testes que falham.**
  - Os totais de dezembro ignoram as transações de novembro, e o saldo é rendimentos menos gastos.
  - `expensesByCategory` soma por categoria e não inclui rendimentos.
  - **Review Focus 3** (no `store.test.ts`): chamar `setInvoicePaid(id,true)` duas vezes deixa exatamente 1 transação com esse `invoiceId`. Depois, `setInvoicePaid(id,false)` deixa 0.
  - `pendingInvoices` conta como atrasada uma fatura com `dueDate` anterior a hoje.
- [ ] **Step 2:** os testes falham. **Step 3:** implementar. **Step 4:** os testes passam.
- [ ] **Step 5: UI.**
  - Seletor de mês (anterior e seguinte).
  - Três cartões de totais: Rendimentos, Gastos e Saldo.
  - Gráfico de barras horizontais (Recharts) dos gastos por categoria.
  - Lista de transações com filtro por tipo.
  - Separador Faturas com Pendentes (as atrasadas a vermelho) e Pagas, e um botão "Marcar como paga".
  - O valor entra pelo `parseEUR`; se for inválido, o campo mostra um erro.
- [ ] **Step 6:** build. **Step 7: Commit.** `feat: finanças e faturas a clientes`

---

### Task 6: Hábitos e Goals

**Files:**
- Create: `src/lib/habits.ts`, `src/lib/goals.ts`, `src/features/habits/*`, `src/features/goals/*`, `src/app/habitos/page.tsx`, `src/app/goals/page.tsx`
- Test: `tests/habits.test.ts`, `tests/goals.test.ts`

**Interfaces:**
- Produces:
  - `isDue(h: Habit, date: DateKey): boolean`
  - `streaks(h: Habit, logs: HabitLog[], today: DateKey): { current: number; best: number }`
  - `goalProgress(g: Goal): number`, entre 0 e 1. Com itens, é a fração dos itens feitos. Sem itens, é `g.done ? 1 : 0`.
  - `periodKeyFor(period, d: Date): string`
- Store: `toggleHabit(habitId, date)`, `toggleGoalItem(goalId, itemId)`, `addGoalItem(goalId, title)`.

- [ ] **Step 1: Testes que falham.** **Review Focus 4:**
  - Um hábito de segunda a sexta, feito nos últimos 3 dias úteis e hoje (terça) ainda por fazer, tem `current` igual a 3.
  - Se o sábado e o domingo estiverem pelo meio, não quebram a sequência.
  - Se falhar um dia aplicável que não seja hoje, `current` volta a 0.
  - `best` é a maior sequência no histórico.
  - Na goals: 2 de 4 itens feitos dá 0.5, e sem itens com `done` dá 1.
- [ ] **Step 2:** os testes falham. **Step 3:** implementar. **Step 4:** os testes passam.
- [ ] **Step 5: UI.**
  - Hábitos: lista com uma checkbox para hoje, a sequência atual e a melhor, e a grelha das últimas 5 semanas (os dias não aplicáveis aparecem esbatidos). O formulário tem o nome e os dias da semana.
  - Goals: separadores Mês e Ano, com seletor de período. Cada goal mostra uma barra de progresso, os subitens marcáveis e um campo para adicionar subitens.
- [ ] **Step 6:** build. **Step 7: Commit.** `feat: hábitos e goals`

---

### Task 7: Calendário

**Files:**
- Create: `src/lib/calendar.ts`, `src/features/calendar/month-view.tsx`, `week-view.tsx`, `event-form.tsx`, `src/app/calendario/page.tsx`
- Test: `tests/calendar.test.ts`

**Interfaces:**
- Produces: `type CalItem = { kind: 'aula'|'tarefa'|'fatura'|'evento'; id: ID; date: DateKey; time?: Time; endTime?: Time; title: string; color?: string; done?: boolean }` e `calendarItems(data: AppData, from: DateKey, to: DateKey): CalItem[]`, ordenado por data e depois por hora (os itens sem hora ficam primeiro). As aulas são expandidas a partir dos `classSlots` para cada dia do intervalo. As tarefas só entram se tiverem `due`. As faturas pendentes entram na `dueDate`.

- [ ] **Step 1: Testes que falham.**
  - Para uma semana: um slot de segunda gera 1 item de aula na segunda.
  - Uma tarefa sem `due` não aparece.
  - Uma fatura paga não aparece.
  - Um evento às 09:00 vem antes de uma aula às 10:15 no mesmo dia.
- [ ] **Step 2:** os testes falham. **Step 3:** implementar. **Step 4:** os testes passam.
- [ ] **Step 5: UI.**
  - Alternância entre Mês e Semana, e navegação anterior, hoje e seguinte.
  - Vista de mês: grelha de 6×7 a começar à segunda, com até 3 itens por dia e "+N".
  - Vista de semana: colunas por dia com os itens por hora.
  - Clicar num dia abre o formulário de evento com essa data. Clicar num item leva à secção correspondente.
- [ ] **Step 6:** build. **Step 7: Commit.** `feat: calendário unificado`

---

### Task 8: Notas com BlockNote

**Files:**
- Create: `src/lib/notes.ts`, `src/features/notes/note-editor.tsx`, `note-tree.tsx`, `src/app/notas/page.tsx`
- Test: `tests/notes.test.ts`

**Interfaces:**
- Produces:
  - `blocksToText(blocks: unknown[]): string`: percorre recursivamente `content[].text` e `children`.
  - `searchNotes(notes: NotePage[], q: string): NotePage[]`: ignora maiúsculas e acentos (`normalize('NFD')`), procura no título e no texto, e ordena por `updatedAt` descendente.
  - `buildTree(notes): { page: NotePage; children: … }[]`
  - `descendantIds(notes, id): ID[]`
- Store: `removeNote(id)` apaga também as subpáginas.

- [ ] **Step 1: Testes que falham.**
  - `blocksToText` de um parágrafo com um filho devolve o texto dos dois.
  - `searchNotes(..., 'matematica')` encontra o título "Matemática".
  - `descendantIds` de uma página com neto devolve 2 ids.
- [ ] **Step 2:** os testes falham. **Step 3:** implementar. **Step 4:** os testes passam.
- [ ] **Step 5: UI.**
  - O `note-editor` é carregado com `dynamic(() => import(...), { ssr: false })` e usa `useCreateBlockNote({ initialContent })` e `BlockNoteView` do `@blocknote/shadcn`. Importar `@blocknote/shadcn/style.css`.
  - O `onChange` grava com debounce de 500 ms para `update('notes', id, { content, updatedAt })`.
  - O editor tem `key={id}`, para reiniciar ao trocar de página.
  - À esquerda fica a árvore com "Nova página" e "Nova subpágina", com a pesquisa por cima.
  - O título é editável no topo da página.
- [ ] **Step 6:** build. No browser: escrever, usar "/" para inserir um título, recarregar e confirmar que fica.
- [ ] **Step 7: Commit.** `feat: notas em blocos com pesquisa`

---

### Task 9: Painel Início e Cmd+K

**Files:**
- Create: `src/features/dashboard/*.tsx` (um cartão por bloco), `src/components/command-palette.tsx`
- Modify: `src/app/page.tsx`, `src/components/app-shell.tsx` (montar a paleta)

**Interfaces:**
- Consumes: `currentAndNext`, `bucketTasks`, `DueBadge`, `monthTotals`, `pendingInvoices`, `isDue`, `streaks`, `goalProgress`, `periodKeyFor` e `useNow`. Não há lógica nova: o painel só compõe.
- Produces: `<CommandPalette />`, que abre com `Cmd+K` ou `Ctrl+K`.

- [ ] **Step 1: Cartões do painel, por esta ordem:**
  - Cabeçalho com a data por extenso.
  - **Agora:** a aula atual e a seguinte. Se não houver aulas, mostra "Sem aulas hoje".
  - **Lembretes:** as tarefas de hoje com `dueTime` e as atrasadas, com o `DueBadge`.
  - **Próximos prazos:** os testes, trabalhos e faturas dos próximos 14 dias.
  - **Este mês:** rendimentos, gastos e faturas pendentes, com contagem e total.
  - **Hábitos de hoje:** só os que se aplicam hoje, com checkbox.
  - **Goals:** o progresso do mês e do ano.
  - **Tarefas de hoje:** as que não têm hora.
  - Cada cartão leva à sua secção.
- [ ] **Step 2: Paleta (cmdk, via `command` do shadcn).**
  - O grupo "Criar" tem Tarefa, Gasto, Rendimento, Fatura, Evento e Nota. Cada um abre o formulário da respetiva feature num `Dialog`, por isso esses formulários exportam o componente sem depender da página.
  - O grupo "Ir para" tem as 9 secções.
  - Criar uma nota leva a `/notas?id=…`.
- [ ] **Step 3: Verificação manual completa (Spec → Verificação).**
  - Criar um item de cada tipo pela paleta e recarregar: tudo fica.
  - O painel mostra a aula atual de um slot criado para agora.
  - A contagem de um lembrete muda em 30 s.
  - Exportar, apagar tudo e importar: os dados voltam.
- [ ] **Step 4:** `npx vitest run`, `npm run lint` e `npm run build` passam.
- [ ] **Step 5: Commit.** `feat: painel mission control e paleta Cmd+K`

---

### Task 10: Polimento visual contra a referência

**Files:** os componentes de `src/features/*` e `src/components/kit/*`, só ajustes de estilo.

- [ ] **Step 1:** Invocar as skills `unslop` e `impeccable`, por esta ordem.
- [ ] **Step 2:** Tirar uma captura de cada uma das 9 rotas com `npm run dev`, a 1440×900, e comparar com `docs/referencia/lendora/01.webp`, `12.webp` e `13.webp`. Corrigir espaçamentos, pesos de letra, raios, pílulas de estado e números grandes que fujam da Linguagem visual.
- [ ] **Step 3:** Verificar que há no máximo um `GradientCard` por ecrã e que não há bold, sombras fortes nem cores fora da paleta (`grep -rn "font-bold\|font-semibold" src` sem resultados).
- [ ] **Step 4:** `npm run lint`, `npm run build` e `npx vitest run` passam.
- [ ] **Step 5: Commit.** `style: polimento visual segundo a referência`
