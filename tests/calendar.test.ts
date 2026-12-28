import { describe, expect, it } from "vitest";
import { addDays, isIsoDate, todayInSaoPaulo, weekOf } from "@/lib/calendar";
import { firstSharedDate, occursOn, type Recurrence } from "@/modules/professional/recurrence";

const START = "2026-03-03";
const recurrence = (changes: Partial<Recurrence> = {}): Recurrence => ({
  startDate: START,
  endDate: null,
  hour: 16,
  intervalWeeks: 1,
  ...changes,
});

describe("calendário", () => {
  it("muda o dia à meia-noite de São Paulo", () => {
    expect(todayInSaoPaulo(new Date("2026-03-04T02:59:59Z"))).toBe("2026-03-03");
    expect(todayInSaoPaulo(new Date("2026-03-04T03:00:00Z"))).toBe("2026-03-04");
  });

  it("monta a semana de segunda a domingo, inclusive na virada do ano", () => {
    expect(weekOf("2027-01-03")).toEqual(weekOf("2026-12-28"));
    expect(weekOf("2027-01-03")[0]).toBe("2026-12-28");
  });

  it("recusa datas que não existem", () => {
    expect(["2026-02-29", "2026-13-01", "03/03/2026", ""].map(isIsoDate)).toEqual([false, false, false, false]);
    expect(isIsoDate("2028-02-29")).toBe(true);
  });
});

describe("recorrência", () => {
  it("mantém a alternância quinzenal", () => {
    const biweekly = recurrence({ intervalWeeks: 2 });
    const dates = ["2026-03-03", "2026-03-10", "2026-03-17", "2026-03-24", "2026-03-31"];
    expect(dates.filter((date) => occursOn(biweekly, date))).toEqual(["2026-03-03", "2026-03-17", "2026-03-31"]);
  });

  it("respeita início e fim", () => {
    const limited = recurrence({ endDate: "2026-03-10" });
    expect(["2026-02-24", "2026-03-03", "2026-03-10", "2026-03-17"].map((date) => occursOn(limited, date))).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });

  it("acha o primeiro choque igual a uma busca dia a dia", () => {
    const offsets = [0, 1, 7, 14, 21];
    const intervals = [1, 2];
    const endings = [null, addDays(START, 7), addDays(START, 21)];
    const all = offsets.flatMap((offset) =>
      intervals.flatMap((intervalWeeks) =>
        endings.map((endDate) => recurrence({ startDate: addDays(START, offset), intervalWeeks, endDate })),
      ),
    );
    const days = Array.from({ length: 60 }, (_, offset) => addDays(START, offset));
    for (const first of all) {
      for (const second of all) {
        const expected = days.find((day) => occursOn(first, day) && occursOn(second, day)) ?? null;
        expect(firstSharedDate(first, second)).toBe(expected);
      }
    }
    expect(firstSharedDate(recurrence(), recurrence({ hour: 17 }))).toBeNull();
  });
});
