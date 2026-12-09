import { describe, expect, it } from "vitest";
import { formatEUR, parseEUR, splitEUR } from "@/lib/money";

describe("money", () => {
  it("parseEUR aceita vírgula, ponto e símbolo", () => {
    expect(parseEUR("12,5")).toBe(1250);
    expect(parseEUR("12.50")).toBe(1250);
    expect(parseEUR("€ 12,50")).toBe(1250);
    expect(parseEUR("1 240,00")).toBe(124000);
  });
  it("parseEUR rejeita lixo e vazio", () => {
    expect(parseEUR("abc")).toBeNull();
    expect(parseEUR("")).toBeNull();
    expect(parseEUR("-5")).toBeNull();
  });
  it("formatEUR formata em pt-PT", () => {
    expect(formatEUR(1250)).toContain("12,50");
    expect(formatEUR(1250)).toContain("€");
  });
  it("splitEUR separa inteiro e resto", () => {
    const { whole, rest } = splitEUR(124000);
    expect(whole.replace(/\s/g, " ")).toBe("1 240");
    expect(rest).toMatch(/^,00\s€$/);
  });
});
