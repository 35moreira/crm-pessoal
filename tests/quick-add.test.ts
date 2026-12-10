import { describe, expect, it } from "vitest";
import { describeWhen, parseQuickEvent } from "@/lib/quick-add";

// quarta-feira, 9 de dezembro de 2026, 10:00
const now = new Date(2026, 11, 9, 10, 0);
const p = (s: string) => parseQuickEvent(s, now);

describe("parseQuickEvent", () => {
  it("dia relativo e hora", () => {
    expect(p("ginásio amanhã às 18h")).toEqual({ title: "Ginásio", date: "2026-12-10", time: "18:00" });
    expect(p("jantar hoje 20:30")).toEqual({ title: "Jantar", date: "2026-12-09", time: "20:30" });
    expect(p("dentista depois de amanhã às 9h15")).toEqual({ title: "Dentista", date: "2026-12-11", time: "09:15" });
  });

  it("dias da semana", () => {
    expect(p("reunião com o João na sexta às 10h")).toEqual({ title: "Reunião com o João", date: "2026-12-11", time: "10:00" });
    expect(p("futebol segunda-feira 19h")).toEqual({ title: "Futebol", date: "2026-12-14", time: "19:00" });
    expect(p("aula quarta às 9")?.date).toBe("2026-12-09");
    expect(p("aula na próxima quarta às 9")?.date).toBe("2026-12-16");
  });

  it("datas explícitas", () => {
    expect(p("consulta dia 12 às 10")).toEqual({ title: "Consulta", date: "2026-12-12", time: "10:00" });
    expect(p("pagar renda dia 1")).toEqual({ title: "Pagar renda", date: "2027-01-01" });
    expect(p("exame 15/1 às 14h")?.date).toBe("2027-01-15");
    expect(p("viagem 3 de março")?.date).toBe("2027-03-03");
    expect(p("natal 25 de dezembro")?.date).toBe("2026-12-25");
  });

  it("formas da hora", () => {
    expect(p("café às 3 da tarde")?.time).toBe("15:00");
    expect(p("café às 3 e meia da tarde")?.time).toBe("15:30");
    expect(p("almoço ao meio-dia")?.time).toBe("12:00");
    expect(p("call das 15h às 16h")).toEqual({ title: "Call", date: "2026-12-09", time: "15:00", endTime: "16:00" });
    expect(p("treino 7h da manhã")?.time).toBe("07:00");
  });

  it("intervalo de horas", () => {
    expect(p("ossis amanha 13:00-16:00")).toEqual({ title: "Ossis", date: "2026-12-10", time: "13:00", endTime: "16:00" });
    expect(p("reunião sexta 10h - 12h30")).toEqual({ title: "Reunião", date: "2026-12-11", time: "10:00", endTime: "12:30" });
    expect(p("turno 22h-2h")?.endTime).toBeUndefined();
  });

  it("sem data nem hora não é evento", () => {
    expect(p("ginásio")).toBeUndefined();
    expect(p("comprar 2 pacotes de leite")).toBeUndefined();
    expect(p("amanhã")).toBeUndefined();
  });

  it("horas impossíveis são ignoradas", () => {
    expect(p("coisa às 25h")).toBeUndefined();
  });
});

describe("describeWhen", () => {
  it("hoje, amanhã e outros dias", () => {
    expect(describeWhen({ date: "2026-12-09", time: "18:00" }, now)).toBe("hoje · 18:00");
    expect(describeWhen({ date: "2026-12-10" }, now)).toBe("amanhã");
    expect(describeWhen({ date: "2026-12-11", time: "10:00" }, now)).toBe("sex, 11 dez · 10:00");
    expect(describeWhen({ date: "2026-12-10", time: "13:00", endTime: "16:00" }, now)).toBe("amanhã · 13:00–16:00");
  });
});
