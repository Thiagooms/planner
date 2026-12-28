import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDatabase } from "@/db/client";
import { getDay } from "@/modules/professional/agenda";
import { createBlock } from "@/modules/professional/blocks";
import { getStudentHistory } from "@/modules/professional/history";
import { deleteRecord, saveRecord, updateGradedActivity, type RecordInput } from "@/modules/professional/records";
import { gradedActivities, sessionParticipants, sessionRecords } from "@/modules/professional/schema";
import { createSeries, endSeries } from "@/modules/professional/series";
import { cancelSession, createSession, updateSession } from "@/modules/professional/sessions";
import { deleteStudent } from "@/modules/professional/students";
import { createTeacher, createTestStudent, sessionAt, slotStatus } from "./support/professional";

const db = createDatabase(inject("databaseUrl"));
const [FIRST, SECOND, THIRD] = ["2026-03-03", "2026-03-10", "2026-03-17"];

let userId: string;
let ana: string;
let bia: string;

const completed = (changes: Partial<RecordInput> = {}): RecordInput => ({
  outcome: "completed",
  absentStudentIds: [],
  activities: [],
  ...changes,
});
const missed = (changes: Partial<RecordInput> = {}) => completed({ outcome: "missed", ...changes });
const exam = (studentId: string) => ({
  studentId,
  kind: "exam" as const,
  status: "pending" as const,
  supportScore: null,
  notes: null,
});
const session = async (studentIds = [ana], content: string | null = "Past simple", date = FIRST, hour = 16) =>
  (await createSession(db, userId, { date, hour, kind: "makeup", studentIds, content, description: "Avulsa" })).ref;
const series = async (studentIds = [ana]) =>
  (
    await createSeries(db, userId, {
      kind: "fixed_support",
      startDate: FIRST,
      endDate: null,
      hour: 16,
      intervalWeeks: 1,
      studentIds,
    })
  ).id;
const historyOf = async (studentId: string) => (await getStudentHistory(db, userId, studentId)).entries;

beforeEach(async () => {
  userId = await createTeacher(db);
  ana = await createTestStudent(db, userId, "Ana Fictícia");
  bia = await createTestStudent(db, userId, "Bia Fictícia");
});

afterAll(() => db.$client.end());

describe("registro da monitoria", () => {
  it("aproveita o conteúdo previsto quando nenhum é informado", async () => {
    const ref = await session();
    expect((await saveRecord(db, userId, ref, completed())).record).toMatchObject({
      outcome: "completed",
      workedContent: "Past simple",
      absentStudentIds: [],
    });
    expect((await saveRecord(db, userId, ref, completed({ workedContent: null }))).record?.workedContent).toBeNull();
  });

  it("registra uma ocorrência do apoio fixo sem afetar as outras", async () => {
    const id = await series();
    await saveRecord(db, userId, `${id}_${SECOND}`, completed({ workedContent: "Leitura", notes: "Evoluiu bem" }));
    expect(await sessionAt(db, userId, SECOND, 16)).toMatchObject({
      ref: `${id}_${SECOND}`,
      record: { workedContent: "Leitura", notes: "Evoluiu bem" },
    });
    expect((await sessionAt(db, userId, FIRST, 16))?.record).toBeNull();
    expect((await sessionAt(db, userId, THIRD, 16))?.record).toBeNull();
  });

  it("substitui o registro anterior por inteiro", async () => {
    const ref = await session([ana, bia]);
    await saveRecord(db, userId, ref, completed({ absentStudentIds: [bia], activities: [exam(ana)], notes: "Antes" }));
    const { record } = await saveRecord(db, userId, ref, completed({ absentStudentIds: [ana] }));
    expect(record).toMatchObject({ absentStudentIds: [ana], activities: [], notes: null });
  });

  it("marca todos como ausentes em uma falta", async () => {
    const { record } = await saveRecord(db, userId, await session([ana, bia]), missed({ activities: [exam(ana)] }));
    expect(record).toMatchObject({ outcome: "missed", workedContent: null, activities: [{ studentId: ana }] });
    expect(record?.absentStudentIds.sort()).toEqual([ana, bia].sort());
  });

  it("recusa presença ou atividade incoerente sem gravar nada", async () => {
    const ref = await session([ana]);
    const invalid = [
      completed({ absentStudentIds: [ana] }),
      completed({ absentStudentIds: [bia] }),
      completed({ activities: [exam(bia)] }),
    ];
    for (const input of invalid) {
      await expect(saveRecord(db, userId, ref, input)).rejects.toMatchObject({ code: "invalid_attendance" });
    }
    expect((await sessionAt(db, userId, FIRST, 16))?.record).toBeNull();
  });

  it("aceita monitoria do dia e avulsa sem aluno, mas não futura ou cancelada", async () => {
    const ref = await session([]);
    await expect(saveRecord(db, userId, ref, completed(), "2026-03-02")).rejects.toMatchObject({
      code: "session_in_future",
    });
    expect((await saveRecord(db, userId, ref, completed(), FIRST)).record?.outcome).toBe("completed");

    const cancelled = await session([ana], null, SECOND);
    await cancelSession(db, userId, cancelled);
    await expect(saveRecord(db, userId, cancelled, completed())).rejects.toMatchObject({ code: "session_cancelled" });
  });

  it("protege a monitoria registrada até o registro ser removido", async () => {
    const ref = await session();
    await saveRecord(db, userId, ref, completed({ activities: [exam(ana)] }));
    const recorded = { code: "session_recorded" };
    await expect(updateSession(db, userId, ref, { hour: 17 })).rejects.toMatchObject(recorded);
    await expect(cancelSession(db, userId, ref)).rejects.toMatchObject(recorded);
    const block = { date: FIRST, startHour: 0, endHour: 24, confirmedRefs: [ref] };
    await expect(createBlock(db, userId, block)).rejects.toMatchObject(recorded);
    expect(await slotStatus(db, userId, FIRST, 17)).toBe("free");

    await deleteRecord(db, userId, ref);
    await expect(deleteRecord(db, userId, ref)).rejects.toMatchObject({ code: "not_found" });
    expect(await historyOf(ana)).toEqual([]);
    expect(await updateSession(db, userId, ref, { hour: 17 })).toMatchObject({ hour: 17, content: "Past simple" });
  });

  it("sobrevive ao encerramento da recorrência", async () => {
    const id = await series();
    await saveRecord(db, userId, `${id}_${SECOND}`, completed({ workedContent: "Leitura" }));
    await endSeries(db, userId, id, FIRST);
    expect(await slotStatus(db, userId, FIRST, 16)).toBe("free");
    expect((await sessionAt(db, userId, SECOND, 16))?.record?.workedContent).toBe("Leitura");
    expect(await historyOf(ana)).toHaveLength(1);
  });
});

describe("atividade avaliativa", () => {
  it("passa de pendente a entregue com pontuação livre", async () => {
    const { record } = await saveRecord(db, userId, await session(), completed({ activities: [exam(ana)] }));
    const [{ id }] = record!.activities;
    await updateGradedActivity(db, userId, id, { status: "delivered", supportScore: "7,5 de 10" });
    expect((await historyOf(ana))[0].activities).toEqual([
      { ...exam(ana), id, status: "delivered", supportScore: "7,5 de 10" },
    ]);
  });
});

describe("histórico do aluno", () => {
  it("mostra só o que foi registrado, do mais recente ao mais antigo", async () => {
    const id = await series([ana, bia]);
    await saveRecord(db, userId, `${id}_${FIRST}`, completed({ workedContent: "A", activities: [exam(bia)] }));
    await saveRecord(db, userId, `${id}_${THIRD}`, completed({ workedContent: "C", absentStudentIds: [ana] }));
    await saveRecord(db, userId, await session([bia], "Só da Bia", SECOND, 17), completed());

    expect(await historyOf(ana)).toMatchObject([
      { ref: `${id}_${THIRD}`, outcome: "missed", workedContent: "C" },
      { ref: `${id}_${FIRST}`, outcome: "completed", workedContent: "A", activities: [] },
    ]);
    expect((await historyOf(bia)).map(({ workedContent, activities }) => [workedContent, activities.length])).toEqual([
      ["C", 0],
      ["Só da Bia", 0],
      ["A", 1],
    ]);
  });

  it("é apagado com o aluno, sem afetar o dos outros", async () => {
    const id = await series([ana, bia]);
    const ref = `${id}_${FIRST}`;
    await saveRecord(db, userId, ref, completed({ activities: [exam(ana), exam(bia)] }));
    await updateSession(db, userId, `${id}_${SECOND}`, { studentIds: [ana] });
    await saveRecord(db, userId, `${id}_${SECOND}`, completed({ notes: "Só da Ana" }));
    await saveRecord(db, userId, await session([ana], "Avulsa da Ana", FIRST, 17), completed());

    await deleteStudent(db, userId, ana);

    await expect(getStudentHistory(db, userId, ana)).rejects.toMatchObject({ code: "not_found" });
    expect(await historyOf(bia)).toMatchObject([{ ref, activities: [{ studentId: bia }] }]);
    expect(await db.select().from(sessionRecords).where(eq(sessionRecords.userId, userId))).toHaveLength(1);
    expect(await db.select().from(gradedActivities).where(eq(gradedActivities.userId, userId))).toHaveLength(1);
    expect((await getDay(db, userId, SECOND)).cancelled).toMatchObject([{ record: null, students: [] }]);
  });
});

describe("duas contas", () => {
  it("não leem nem alteram registros uma da outra", async () => {
    const ref = await session();
    const { record } = await saveRecord(db, userId, ref, completed({ activities: [exam(ana)] }));
    const before = await getStudentHistory(db, userId, ana);
    const other = await createTeacher(db);
    const forbidden = [
      () => getStudentHistory(db, other, ana),
      () => saveRecord(db, other, ref, missed()),
      () => deleteRecord(db, other, ref),
      () => updateGradedActivity(db, other, record!.activities[0].id, { status: "delivered" }),
    ];
    for (const attempt of forbidden) await expect(attempt()).rejects.toMatchObject({ code: "not_found" });
    expect(await getStudentHistory(db, userId, ana)).toEqual(before);
  });

  it("não se misturam no banco", async () => {
    const ref = await session();
    const other = await createTeacher(db);
    const mixed = db.insert(sessionRecords).values({ sessionId: ref, userId: other, outcome: "completed" });
    await expect(mixed).rejects.toMatchObject({ cause: { code: "23503" } });
    expect(await db.select().from(sessionParticipants).where(eq(sessionParticipants.userId, other))).toEqual([]);
  });
});
