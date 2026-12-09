# Design — Mission Control pessoal (crm-idea)

> Guardar, depois de aprovado, em `/Users/moreira/Desktop/CODE/crm-idea/docs/superpowers/specs/2026-12-09-mission-control-design.md`.

## Intenção
O utilizador quer organizar a vida toda numa só app: escola, dinheiro, trabalhos para clientes, tarefas, hábitos, goals e notas. Hoje isto está espalhado. "CRM pessoal" significa gerir a própria vida, não uma lista de contactos. A referência de estrutura é a PEAK (uma Casa com resumo e depois secções), mas mais básica e pessoal.

Sucesso: abrir a app de manhã e ver logo o que importa hoje (aula agora, prazos, lembretes com hora, dinheiro do mês), e registar qualquer coisa em segundos.

## Objetivos
- Um painel inicial que mostra tudo o que é relevante hoje.
- Uma secção completa para cada área, acessível pela navegação no topo.
- Registo rápido de qualquer item a partir de qualquer ecrã.

## Fora do âmbito (v1)
- Contactos ou pessoas (não há CRM de contactos).
- Login, sincronização, Supabase, deploy.
- Notificações do sistema ou push. Os lembretes são só visuais, dentro da app.
- Ligação ao Google Calendar ou importação de `.ics`.
- Notas escolares, médias e faltas.
- Versão mobile nativa. Pode ser responsiva, mas o alvo é o desktop.

## Anti-objetivos (falha mesmo que funcione)
- Perder dados: tudo tem de sobreviver a recarregar a página e ter exportação para JSON.
- Ser lenta ou exigir muitos cliques para registar um gasto ou uma tarefa.
- Parecer um template genérico. O visual segue a referência do Behance.

## Restrições
- Web local em Next.js, a correr no Mac (`npm run dev`).
- Dados só no browser, sem servidor.
- Pasta: `/Users/moreira/Desktop/CODE/crm-idea`.
- Interface em pt-PT, valores em EUR, semana a começar à segunda-feira.

## Abordagens consideradas
- **A. Painel e secções (escolhida pelo utilizador).** Casa com resumo e navegação para cada área. Segue a estrutura da PEAK e dá espaço ao calendário e às notas.
- B. Uma página só, em cartões. Rejeitada: o editor de notas e o calendário mensal não cabem.
- C. Tudo dentro de notas, estilo Notion. Rejeitada: obrigava a construir um Notion, e as contas e o "aula agora" ficavam difíceis.

## Decidido pelo utilizador
- Next.js local e dados em localStorage, sem login.
- Estrutura A.
- Escola: horário semanal, mais testes e trabalhos com datas.
- Finanças: gastos, rendimentos e faturas a clientes.
- Tarefas e trabalhos com data, hábitos, goals mensais e anuais.
- Goals: lista que se marca à mão, com progresso. Não se ligam aos dados.
- Lembretes com hora limite ("responder ao cliente até às 15h"), sem notificações.
- Calendário só interno.
- Notas tipo Notion, com editor de blocos.
- Sem lista de contactos.
- Visual: referência Lendora (Behance), em `docs/referencia/lendora/`. Ver a secção Linguagem visual.

## Linguagem visual (referência Lendora, em `docs/referencia/lendora/`)
Mockups de referência: `docs/visual/depois.html` (Início) e `docs/visual/financas.html` (Finanças), com capturas em `docs/visual/*.png`. `docs/visual/antes.html` mostra a versão anterior.

**Direção.** Painel diário de um estudante que também trabalha para clientes. Carácter: calmo, exato, um pouco solar. Mundo: papel creme de agenda à luz da manhã; o gradiente é a luz do dia e só aparece no "Agora". Momentos ricos: o cartão "Agora" e os números grandes em dois tons. Assinatura: o ponto de 6 px.

**Fonte.** Urbanist (`next/font/google`), pesos 300, 400 e 500. Nunca bold. `font-variant-numeric: tabular-nums` em todo o lado.

| Uso | Tamanho / linha | Peso | Tracking |
|---|---|---|---|
| Meta, contagens, pílulas | 12 / 16 | 400 (pílulas 500) | +0.01em |
| Secundário, legendas | 13 / 18 | 400 | 0 |
| Corpo, navegação | 14 / 20 | 400 (ativo 500) | 0 |
| Título de cartão | 16 / 22 | 500 | 0 |
| Número médio | 32 / 1 | 300 | -0.02em |
| Título da página, disciplina no "Agora" | 40 / 44 | 300 | -0.02em |
| Número grande (resumo de Finanças) | 44 / 1 | 300 | -0.03em |
| Número grande (Este mês no Início) | 56 / 1 | 300 | -0.03em |

O título da página também é em dois tons: "Quarta," em `--ink` e "9 de dezembro" em `--ink-faint`.

**Tokens de cor** (`globals.css`):
- Neutros: `--bg #FBFAF7`, `--surface #FFFFFF`, `--raised #F5F3EE` (hover de linhas, teclas), `--track #EFECE5` (fundo da navegação, segmentados e barras), `--line rgba(34,37,39,.07)`, `--line-strong rgba(34,37,39,.14)`.
- Texto: `--ink #222527`, `--ink-2 #5D6063` (secundário), `--ink-3 #76797C` (meta, cerca de 4.5:1 no branco), `--ink-faint #939597` (decimais e denominadores dos números grandes; só em texto grande, 3:1).
- Marca: `--yellow #FFE171`, `--red #FF7162`, `--blue #D7E1FE`, `--orange #FFC46B`. Suaves para fundos: `--yellow-soft #FFF5CC`, `--red-soft #FFE8E4`, `--blue-soft #EEF2FE`. Vermelho como texto: `--red-ink #C2402F`.
- Pontos: amarelo `#FFD84D`, vermelho `#FF7162`, azul `#AFC2FB`, neutro `rgba(34,37,39,.22)`. São tons um passo mais fortes do que a marca, para um ponto de 6 px se ler no branco.
- O texto sobre amarelo e sobre vermelho é sempre `--ink` (o branco sobre `#FF7162` não passa o contraste).

**Cartão em gradiente.** No máximo um por ecrã: o "Agora" no Início. Nenhum outro ecrã tem gradiente de superfície. Fundo: `linear-gradient(170deg, #D7E1FE 0%, #E6E7EC 30%, #FFE171 68%, #FFC46B 100%)` com um brilho `radial-gradient(90% 60% at 90% 4%, rgba(255,255,255,.6), transparent 70%)`. O texto é escuro (`--ink`, secundário `rgba(34,37,39,.62)`), não branco. Conteúdo: título "Agora" e a hora, a disciplina em 40 Light, sala e professor, uma régua da aula (barra de 4 px com marcador, hora de início, "faltam N min" e hora de fim) e, em baixo, um painel `rgba(255,255,255,.62)` com raio 16 e "A seguir".

**Números grandes.** Peso 300; parte inteira em `--ink`, decimais, "€" e denominador em `--ink-faint`. Formato pt-PT: "1 240,00 €". Por baixo: legenda em 13 `--ink-3` e, quando houver, a comparação em 12 ("+180,00 € face a novembro"). Sem ícones nem mini-gráficos nos cartões de números.

**Navegação.** Pílulas no topo numa calha `--track` com 4 px de padding; cada separador tem 32 px de altura e 14 px de padding lateral, em `--ink-2`. O ativo é `--surface` com `--shadow-float`, em `--ink` e peso 500. Barra de topo com 72 px: marca à esquerda (ponto escuro com um ponto amarelo e "Mission Control"), separadores ao centro, e à direita "Pesquisar" (pílula branca com contorno e tecla `⌘K`) e "Novo" (pílula preta, ação principal). Botões com 36 px de altura.

**Estados.** Pílulas de 24 px, texto 12/500: `done` amarelo ("Feito", "Feita", "Paga"), `late` vermelho ("Atrasada", "Atrasado 20 min"), `neutral` com contorno `--line-strong` ("Pendente", "Ativa"), `info` azul. No cabeçalho do Início há uma linha de pílulas de resumo ("2 feitas", "2 atrasadas", "4 por fazer"). Contagens a menos de 1 h ou a menos de 3 dias ficam em `--ink` e peso 500; as outras em `--ink-3`.

**Assinatura: o ponto.** Um ponto de 6 px antes de cada item de lista. É o único marcador de cor nas listas (sem ícones coloridos): vermelho atrasado ou urgente, amarelo feito ou dinheiro que entrou, azul informação ou escola, neutro feito e arquivado. Também aparece na marca.

**Listas.** Linhas com 48 px de altura mínima, padding 6×12, raio 12, `--raised` no hover; a lista sai 12 px para cada lado para o hover alinhar com o padding do cartão. Título 14 e linha secundária 12 `--ink-3`.

**Botões de ícone.** Redondos, 32 px, contorno `--line-strong`, ícone lucide 16 px com traço 1.5 em `--ink-3`. Cada cartão leva no cabeçalho, à direita, um ↗ para a secção ou um + para criar.

**Espaçamento.** Grelha de 4 px. Página com 32 px de margem lateral; grelha de 12 colunas com 16 px de intervalo; cartões com 24 px de padding; cabeçalho do cartão com 32 px de altura e 16 px até ao conteúdo; 32 px entre o título da página e a grelha; 48 px no fim da página.

**Raios.** Cartão 24; painel dentro de cartão 16; linha 12; controlo 10; tecla 6; caixa de marcar 7; pílulas e botões totalmente redondos.

**Sombras** (neutras, nunca coloridas): cartão `0 1px 2px rgba(34,37,39,.04), 0 12px 32px -16px rgba(34,37,39,.10)` mais um contorno `inset 0 0 0 1px var(--line)`; elementos flutuantes e separador ativo `0 1px 2px rgba(34,37,39,.06), 0 6px 16px -6px rgba(34,37,39,.14)`; botão preto `inset 0 1px 0 rgba(255,255,255,.14)`.

**Foco e seleção.** `:focus-visible` com contorno de 2 px em `--ink` e 2 px de afastamento. `::selection` em amarelo com texto `--ink`.

**Caixa de marcar.** 20 px, raio 7, contorno de 1.5 px; marcada fica amarela com o visto escuro.

**Gráficos.** Linha curva de 2.5 px em gradiente vermelho→laranja→amarelo (`#FF7162`, `#FFC46B`, `#FFD84D`), área por baixo em amarelo de 35% a 0%, pontos brancos com contorno da cor da linha, o ponto atual escuro com uma etiqueta escura arredondada e o valor. Grelha tracejada `rgba(34,37,39,.08)` com traço `3 5`, legendas 12 `--ink-3`, e o mês atual em `--ink` 500. Para as categorias, uma lista ordenada com barras finas de 4 px: a maior em laranja→amarelo e as outras em `--ink`. As barras de progresso das goals têm 6 px, em laranja→amarelo sobre `--track`.

**Estados vazios.** Um painel `--raised` com raio 16 dentro do cartão, com um ponto neutro, uma frase em `--ink` 500 a dizer o que falta, uma frase em `--ink-3` com o próximo passo e um botão pequeno. Nunca ilustrações.

**Movimento.** Uma curva para tudo: `cubic-bezier(.22,1,.36,1)`. Hover e pressão em 160 ms (só cor, fundo, sombra e transform). Pressão: `scale(.97)` nos botões e `.9` na caixa de marcar. Uma única entrada ao carregar: os cartões sobem 8 px e aparecem em 420 ms, com 40 ms de intervalo, até ao 6.º. Nada em loop e nada de `transition: all`. Com `prefers-reduced-motion`, só um fade de 200 ms e sem escala.

**Ecrã.** Desktop a partir de 1440 px, com grelha de 12 colunas e muito espaço em branco. No Início: Agora, Lembretes e Próximos prazos (4+4+4); Este mês (8) e Hábitos (4); Tarefas de hoje (7) e Goals (5).

## Ecrãs
**Início (painel):**
- Aula agora e a seguinte.
- Lembretes de hoje, com contagem ("faltam 40 min"), a vermelho quando atrasados.
- Próximos prazos (testes, trabalhos, faturas).
- Resumo do mês: rendimentos, gastos e faturas pendentes.
- Hábitos de hoje, com caixa para marcar.
- Progresso das goals do mês e do ano.
- Tarefas de hoje.

**Secções:**
- **Escola:** grelha de segunda a sexta (disciplina, hora de início e fim, sala, professor, cor). Lista de testes e trabalhos por disciplina, com contagem decrescente.
- **Finanças:** transações (gasto ou rendimento, valor, categoria, data, nota). Totais do mês e gráfico por categoria. Faturas: cliente (texto), descrição, valor, data limite, estado pendente ou paga. Marcar uma fatura como paga cria o rendimento correspondente.
- **Tarefas:** título, data, hora limite opcional (é o lembrete), prioridade, área (Escola, Clientes, Pessoal) e disciplina opcional. Vistas Hoje, Esta semana, Atrasadas e Feitas. Adiar 1 hora ou para amanhã.
- **Hábitos:** nome, dias da semana em que se aplica, registo diário e sequência atual e máxima.
- **Goals:** separadores Mês e Ano. Cada goal tem título e subitens marcáveis; o progresso é a percentagem de subitens feitos, ou feito/não feito se não tiver subitens.
- **Calendário:** vistas de mês e de semana. Junta aulas (a partir do horário), tarefas com data, faturas por data limite e eventos próprios (título, data, hora opcional).
- **Notas:** árvore de páginas com subpáginas, editor BlockNote e pesquisa por título e texto.
- **Definições:** exportar e importar JSON, e apagar tudo (com confirmação).

**Registo rápido:** `Cmd+K` abre uma paleta para criar tarefa, gasto, rendimento, fatura, evento ou nota, ou para saltar para uma secção.

## Stack (escolhas do Claude, o mesmo do leads-dashboard)
- Next.js 16 (App Router, tudo em client components), React 19, TypeScript, Tailwind 4, shadcn, lucide-react, cmdk, sonner e framer-motion.
- Estado: Zustand com `persist` gravado em IndexedDB (`idb-keyval`), em vez de localStorage. O localStorage tem um limite de cerca de 5 MB e as notas em blocos enchem-no depressa. Continua a ser só local, no browser.
- Notas: `@blocknote/react` com `@blocknote/shadcn`.
- Gráficos: Recharts.
- Datas: `date-fns` com locale `pt`.
- Ideias de lógica a portar da PEAK, não os componentes (a PEAK usa Ionic e React 18): `PEAK/nexo-cadence/src/lib/finance.ts`, `consistency.ts` e `date.ts`.

## Modelo de dados (resumo)
`Subject`, `ClassSlot` (subjectId, weekday, start, end, room), `Task` (title, due, dueTime?, priority, area, subjectId?, kind: tarefa|teste|trabalho, done), `Transaction` (type, amount, category, date, note, invoiceId?), `Invoice` (client, description, amount, dueDate, status, paidAt?), `Habit` (name, weekdays[]), `HabitLog` (habitId, date), `Goal` (period: mês|ano, periodKey, title, items[]), `Event` (title, date, time?), `NotePage` (parentId?, title, content BlockNote JSON). Todos com `id` e `createdAt`, e com `version` no JSON exportado.

## Decisões menores tomadas pelo Claude
- Sem recorrências na v1, exceto as aulas (repetem pelo horário) e os hábitos (repetem pelos dias da semana).
- Categorias de gasto fixas e editáveis: Comida, Transporte, Escola, Lazer, Subscrições, Outros.
- Não há períodos escolares nem feriados; o horário repete todas as semanas.

## Para o construtor decidir
- A disposição exata dos cartões, dentro da Linguagem visual.
- A organização dos componentes e as animações.

## Verificação
- `npm run build` e `npm run lint` sem erros.
- Testes Vitest para a lógica: aula atual e seguinte, sequências dos hábitos, totais do mês, fatura paga que cria rendimento, e exportar seguido de importar dá o mesmo estado.
- No browser (`npm run dev`): criar um item de cada tipo, recarregar e confirmar que fica; confirmar que o painel mostra a aula atual e a contagem dos lembretes; exportar, apagar tudo e importar.

## Ordem de construção
1. Scaffold, stack, store persistido, navegação no topo, tema Lendora, export e import.
2. Tarefas e lembretes, depois Escola.
3. Finanças e faturas.
4. Hábitos e Goals.
5. Calendário.
6. Notas com BlockNote.
7. Painel Início e `Cmd+K`.
8. Polimento visual, ecrã a ecrã, comparando com a referência.
