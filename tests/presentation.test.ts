import { describe, expect, it } from "vitest";
import { formatDayTitle, formatSlot, formatWeekTitle } from "@/lib/date-format";
import { dayPeriodAt, greetingAt } from "@/lib/day-period";
import { kindDescription, sessionName, sessionState } from "@/modules/professional/presentation";

const student = (fullName: string) => ({ id: fullName, fullName });
const record = { workedContent: null, notes: null, absentStudentIds: [], activities: [] };

describe("datas", () => {
  it("escreve dia, horário e semana em português", () => {
    expect(formatDayTitle("2026-12-28")).toBe("Segunda, 28 de dezembro");
    expect(formatSlot("2026-05-16", 18)).toBe("Sábado, 16 mai, 18h");
    expect(formatWeekTitle("2026-05-11", "2026-05-17")).toBe("Semana de 11 a 17 de maio");
    expect(formatWeekTitle("2026-12-28", "2027-01-03")).toBe("Semana de 28 de dezembro a 3 de janeiro");
  });

  it.each([
    [4, "night", "Boa noite"],
    [5, "day", "Bom dia"],
    [12, "day", "Boa tarde"],
    [16, "afternoon", "Boa tarde"],
    [18, "night", "Boa noite"],
  ])("às %ih usa o cenário %s e diz %s", (hour, period, greeting) => {
    expect(dayPeriodAt(hour)).toBe(period);
    expect(greetingAt(hour)).toBe(greeting);
  });
});

describe("monitoria", () => {
  it("resume os participantes", () => {
    expect(sessionName({ students: [student("Ana Prado")], description: null })).toBe("Ana Prado");
    expect(sessionName({ students: [student("Ana Prado"), student("Bia Lemos")], description: null })).toBe(
      "Ana Prado e mais 1",
    );
    expect(sessionName({ students: [], description: "Plantão" })).toBe("Plantão");
  });

  it("traduz a situação e a recorrência", () => {
    expect(sessionState({ status: "scheduled", record: null })).toBe("planned");
    expect(sessionState({ status: "scheduled", record: { ...record, outcome: "completed" } })).toBe("done");
    expect(sessionState({ status: "scheduled", record: { ...record, outcome: "missed" } })).toBe("absent");
    expect(sessionState({ status: "cancelled", record: null })).toBe("cancelled");
    expect(kindDescription({ kind: "fixed_support", intervalWeeks: 2 })).toBe("Apoio fixo, a cada duas semanas");
    expect(kindDescription({ kind: "makeup", intervalWeeks: null })).toBe("Reposição");
  });
});
