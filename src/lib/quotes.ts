import type { DateKey } from "./types";

export type Quote = { text: string; author: string };

// só citações com autoria confirmada (nada de frases "atribuídas")
export const QUOTES: Quote[] = [
  { text: "Tudo vale a pena se a alma não é pequena.", author: "Fernando Pessoa" },
  { text: "Deus quer, o homem sonha, a obra nasce.", author: "Fernando Pessoa" },
  { text: "Quem quer passar além do Bojador tem que passar além da dor.", author: "Fernando Pessoa" },
  { text: "Primeiro estranha-se, depois entranha-se.", author: "Fernando Pessoa" },
  { text: "Sou do tamanho do que vejo e não do tamanho da minha altura.", author: "Alberto Caeiro" },
  { text: "Se podes olhar, vê. Se podes ver, repara.", author: "José Saramago" },
  { text: "É necessário sair da ilha para ver a ilha.", author: "José Saramago" },
  { text: "Somos aquilo que fazemos repetidamente.", author: "Will Durant" },
  { text: "Não é por as coisas serem difíceis que não ousamos; é por não ousarmos que são difíceis.", author: "Séneca" },
  { text: "Enquanto adiamos, a vida passa.", author: "Séneca" },
  { text: "Sofremos mais na imaginação do que na realidade.", author: "Séneca" },
  { text: "O que impede a ação faz avançar a ação. O que está no caminho torna-se o caminho.", author: "Marco Aurélio" },
  { text: "A única forma de fazer um ótimo trabalho é amar o que fazes.", author: "Steve Jobs" },
  { text: "Design não é só o aspeto. Design é como funciona.", author: "Steve Jobs" },
  { text: "Mantém-te faminto. Mantém-te louco.", author: "Steve Jobs" },
  { text: "A imaginação é mais importante do que o conhecimento.", author: "Albert Einstein" },
  { text: "A vida é como andar de bicicleta: para manter o equilíbrio, tens de continuar em movimento.", author: "Albert Einstein" },
  { text: "Menos, mas melhor.", author: "Dieter Rams" },
  { text: "A melhor maneira de prever o futuro é inventá-lo.", author: "Alan Kay" },
  { text: "Tudo o que temos de decidir é o que fazer com o tempo que nos é dado.", author: "J. R. R. Tolkien" },
  { text: "Quem tem um porquê para viver aguenta quase qualquer como.", author: "Friedrich Nietzsche" },
  { text: "O mérito pertence a quem está de facto na arena.", author: "Theodore Roosevelt" },
  { text: "Faz o que puderes, com o que tens, onde estás.", author: "Theodore Roosevelt" },
  { text: "Só sei que nada sei.", author: "Sócrates" },
  { text: "O tempo é o que mais queremos e o que pior usamos.", author: "William Penn" },
  { text: "Navegar é preciso; viver não é preciso.", author: "Pompeu" },
  { text: "Se queres ir depressa, vai sozinho. Se queres ir longe, vai acompanhado.", author: "Provérbio africano" },
  { text: "Os limites da minha linguagem são os limites do meu mundo.", author: "Ludwig Wittgenstein" },
  { text: "O bom é inimigo do excelente.", author: "Jim Collins" },
  { text: "A vida é o que te acontece enquanto estás ocupado a fazer outros planos.", author: "John Lennon" },
];

// a mesma citação durante o dia todo; muda à meia-noite
export function quoteOfDay(date: DateKey): Quote {
  const [y, m, d] = date.split("-").map(Number);
  // UTC para a mudança de hora não repetir nem saltar um dia
  const day = Date.UTC(y, m - 1, d) / 86_400_000;
  return QUOTES[((day % QUOTES.length) + QUOTES.length) % QUOTES.length];
}
