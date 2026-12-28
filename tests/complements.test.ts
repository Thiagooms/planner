import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDatabase } from "@/db/client";
import { monthGridOf, shiftMonth } from "@/lib/calendar";
import { formatMonthTitle } from "@/lib/date-format";
import { getMonth } from "@/modules/professional/agenda";
import { createBlock, deleteBlock, listBlocks, restoreBlock } from "@/modules/professional/blocks";
import { buildExerciseRequest, removeName } from "@/modules/professional/exercise-request";
import { listPendingActivities } from "@/modules/professional/history";
import { addTopics, deleteTopic, getStudentPlan, restoreTopic } from "@/modules/professional/plans";
import { saveRecord, updateGradedActivity } from "@/modules/professional/records";
import { createSeries } from "@/modules/professional/series";
import { createSession } from "@/modules/professional/sessions";
import { createTeacher, createTestStudent, sessionAt } from "./support/professional";

const db = createDatabase(inject("databaseUrl"));
const TUESDAY = "2026-03-03";
const PERIOD = { date: TUESDAY, startHour: 16, endHour: 18, reason: "Feriado" };

let userId: string;

beforeEach(async () => {
  userId = await createTeacher(db);
});

afterAll(() => db.$client.end());

const series = (studentId: string, intervalWeeks: 1 | 2) => ({
  kind: "fixed_support" as const,
  startDate: TUESDAY,
  endDate: null,
  hour: 16,
  intervalWeeks,
  studentIds: [studentId],
});

describe("mês", () => {
  it("vai da segunda da primeira semana ao domingo da última", () => {
    const march = monthGridOf("2026-03-15");
    expect([march[0], march.at(-1), march.length]).toEqual(["2026-02-23", "2026-04-05", 42]);
    expect(monthGridOf("2027-02-10")).toHaveLength(28);
    expect([shiftMonth("2026-01-31", -1), shiftMonth("2026-12-31", 1)]).toEqual(["2025-12-01", "2027-01-01"]);
    expect(formatMonthTitle("2026-03-15")).toBe("Março de 2026");
  });

  it("mostra monitorias de dias diferentes e bloqueios", async () => {
    const studentId = await createTestStudent(db, userId);
    await createSeries(db, userId, series(studentId, 2));
    await createBlock(db, userId, { ...PERIOD, date: "2026-03-04", confirmedRefs: [] });
    const days = await getMonth(db, userId, "2026-03-20");
    const withStatus = (status: string) =>
      days.filter(({ slots }) => slots.some((slot) => slot.status === status)).map(({ date }) => date);
    expect(withStatus("busy")).toEqual([TUESDAY, "2026-03-17", "2026-03-31"]);
    expect(withStatus("blocked")).toEqual(["2026-03-04"]);
  });
});

describe("desfazer exclusão", () => {
  it("devolve o bloqueio sem cancelar a recorrência que ele escondia", async () => {
    const { id } = await createBlock(db, userId, { ...PERIOD, confirmedRefs: [] });
    const studentId = await createTestStudent(db, userId);
    await createSeries(db, userId, series(studentId, 1));
    await deleteBlock(db, userId, id);
    await restoreBlock(db, userId, id, PERIOD);
    expect(await listBlocks(db, userId, TUESDAY, TUESDAY)).toEqual([{ id, ...PERIOD }]);
    await expect(restoreBlock(db, userId, id, PERIOD)).rejects.toMatchObject({ code: "already_restored" });
    await deleteBlock(db, userId, id);
    expect(await sessionAt(db, userId, TUESDAY, 16)).toBeDefined();
  });

  it("não devolve o bloqueio por cima de monitoria marcada depois", async () => {
    const { id } = await createBlock(db, userId, { ...PERIOD, confirmedRefs: [] });
    await deleteBlock(db, userId, id);
    const studentIds = [await createTestStudent(db, userId)];
    await createSession(db, userId, { date: TUESDAY, hour: 17, kind: "makeup", studentIds });
    await expect(restoreBlock(db, userId, id, PERIOD)).rejects.toMatchObject({ code: "slot_taken" });
    expect(await listBlocks(db, userId, TUESDAY, TUESDAY)).toEqual([]);
  });

  it("devolve o conteúdo do plano para a mesma posição", async () => {
    const studentId = await createTestStudent(db, userId);
    const plan = async () => (await getStudentPlan(db, userId, studentId, TUESDAY)).undated;
    await addTopics(db, userId, studentId, ["A", "B", "C"], TUESDAY);
    const second = (await plan())[1];
    await deleteTopic(db, userId, second.id);
    const restored = { studentId, title: second.title, position: 2 };
    await expect(restoreTopic(db, await createTeacher(db), second.id, restored)).rejects.toMatchObject({
      code: "not_found",
    });
    await restoreTopic(db, userId, second.id, restored);
    expect((await plan()).map(({ title }) => title)).toEqual(["A", "B", "C"]);
    expect((await plan())[1].id).toBe(second.id);
    await expect(restoreTopic(db, userId, second.id, restored)).rejects.toMatchObject({ code: "already_restored" });
  });
});

describe("atividades avaliativas pendentes", () => {
  it("lista só as pendentes da própria conta, da mais antiga para a mais nova", async () => {
    const studentId = await createTestStudent(db, userId, "Ana Fictícia");
    const activity = { studentId, supportScore: null, notes: null, status: "pending" as const };
    for (const [date, kind] of [["2026-03-10", "exam"], [TUESDAY, "recovery"]] as const) {
      await createSession(db, userId, { date, hour: 16, kind: "makeup", studentIds: [studentId] });
      const { ref } = (await sessionAt(db, userId, date, 16))!;
      const activities = [{ ...activity, kind }, { ...activity, kind: "activity" as const, status: "delivered" as const }];
      await saveRecord(db, userId, ref, { outcome: "completed", absentStudentIds: [], activities }, "2026-03-31");
    }
    const pending = await listPendingActivities(db, userId);
    expect(pending).toMatchObject([
      { kind: "recovery", date: TUESDAY, student: { id: studentId, fullName: "Ana Fictícia" } },
      { kind: "exam", date: "2026-03-10" },
    ]);
    expect(await listPendingActivities(db, await createTeacher(db))).toEqual([]);
    await updateGradedActivity(db, userId, pending[0].id, { status: "delivered" });
    expect(await listPendingActivities(db, userId)).toHaveLength(1);
  });
});

describe("pedido para IA", () => {
  const NAME = "Júlia de Ávila Fictícia";

  it("tira o nome do aluno, com ou sem acento e em qualquer caixa", () => {
    expect(removeName("Júlia de Ávila Fictícia erra o verbo", NAME)).toBe("o aluno erra o verbo");
    expect(removeName("a julia e a AVILA; Ju\u0301lia's book", NAME)).toBe("o aluno e o aluno; o aluno's book");
    expect(removeName("A Júlia leu o livro da Júlia para a Ávila", NAME)).toBe("O aluno leu o livro do aluno para o aluno");
    expect(removeName("Juliana estuda verbos de movimento", NAME)).toBe("Juliana estuda verbos de movimento");
  });

  it("monta o texto com nível, conteúdo e dificuldades, sem o nome em nenhum campo", () => {
    const fields = { level: "B1 da Júlia", topic: "Past simple, plano da julia", difficulties: "A Fictícia troca did e was" };
    const text = buildExerciseRequest({ ...fields, count: 8 }, NAME);
    expect(text).toContain("Crie 8 exercícios");
    expect(text).toContain("Conteúdo: Past simple");
    expect(text).toContain("troca did e was");
    expect(text).not.toMatch(/j[uú]lia|[aá]vila|fict[ií]cia/i);
    const short = buildExerciseRequest({ level: "", topic: "Modais", difficulties: " ", count: 5 }, NAME);
    expect(short).not.toMatch(/Nível|Dificuldades/);
  });
});
