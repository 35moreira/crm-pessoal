const fmt = new Intl.NumberFormat("pt-PT", {
  style: "currency",
  currency: "EUR",
  useGrouping: "always",
});

/** Formata cêntimos como "1 240,00 €". */
export function formatEUR(cents: number): string {
  return fmt.format(cents / 100);
}

/** Separa "1 240" de ",00 €" para os números em dois tons. */
export function splitEUR(cents: number): { whole: string; rest: string } {
  const s = formatEUR(cents);
  const i = s.lastIndexOf(",");
  return i === -1 ? { whole: s, rest: "" } : { whole: s.slice(0, i), rest: s.slice(i) };
}

/** Lê um valor escrito pelo utilizador e devolve cêntimos, ou null se for inválido. */
export function parseEUR(input: string): number | null {
  const s = input.replace(/€|\s/g, "");
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s.replace(",", ".")) * 100);
}
