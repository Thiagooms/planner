import { count, eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDatabase } from "@/db/client";
import { getDay, getWeek } from "@/modules/professional/agenda";
import { getAvailability, replaceAvailability } from "@/modules/professional/availability";
import { createBlock, deleteBlock, listBlocks } from "@/modules/professional/blocks";
import { sessionParticipants, students, tutoringSeries, tutoringSessions } from "@/modules/professional/schema";
import { createSeries, endSeries } from "@/modules/professional/series";
import { cancelSession, createSession, restoreSession, updateSession } from "@/modules/professional/sessions";
import { deleteStudent, listStudents, updateStudent } from "@/modules/professional/students";
import { createTeacher, createTestStudent, sessionAt, slotStatus } from "./support/professional";

const db = createDatabase(inject("databaseUrl"));
const TUESDAYS = ["2026-03-03", "2026-03-10", "2026-03-17", "2026-03-24", "2026-03-31"];
const [FIRST, SECOND, THIRD, FOURTH, FIFTH] = TUESDAYS;
const FULL_DAY = { startHour: 0, endHour: 24 };

let userId: string;
let ana: string;
let bia: string;

const single = (date: string, hour = 16, studentIds = [ana]) => ({ date, hour, kind: "makeup" as const, studentIds });
const weekly = (startDate = FIRST, intervalWeeks = 1, hour = 16, studentIds = [ana]) => ({
  kind: "fixed_support" as const,
  startDate,
  endDate: null,
  hour,
  intervalWeeks,
  studentIds,
});
const occupiedTuesdays = async (hour = 16) => {
  const sessions = await Promise.all(TUESDAYS.map((date) => sessionAt(db, userId, date, hour)));
  return TUESDAYS.filter((_, index) => sessions[index]);
};

beforeEach(async () => {
  userId = await createTeacher(db);
  ana = await createTestStudent(db, userId, "Ana Fictícia");
  bia = await createTestStudent(db, userId, "Bia Fictícia");
});

afterAll(() => db.$client.end());

describe("janela de atendimento", () => {
  it("começa de terça a sábado, das 16h às 20h", async () => {
    const week = await getWeek(db, userId, FIRST);
    expect(week.map(({ weekday, slots }) => [weekday, slots.map(({ hour }) => hour)])).toEqual([
      [1, []],
      ...[2, 3, 4, 5, 6].map((weekday) => [weekday, [16, 17, 18, 19]]),
      [0, []],
    ]);
  });

  it("aceita outra janela sem esconder monitoria já marcada", async () => {
    await createSession(db, userId, single(FIRST));
    const windows = [{ weekday: 2, startHour: 9, endHour: 11 }];
    expect(await replaceAvailability(db, userId, windows)).toEqual(windows);
    expect(await getAvailability(db, userId)).toEqual(windows);
    expect((await getDay(db, userId, FIRST)).slots.map(({ hour, status }) => [hour, status])).toEqual([
      [9, "free"],
      [10, "free"],
      [16, "busy"],
    ]);
  });
});

describe("monitoria", () => {
  it("ocupa o horário com vários alunos e um conteúdo", async () => {
    await createSession(db, userId, { ...single(FIRST, 17, [ana, bia]), content: "Past simple" });
    const session = await sessionAt(db, userId, FIRST, 17);
    expect(session?.content).toBe("Past simple");
    expect(session?.students.map(({ fullName }) => fullName)).toEqual(["Ana Fictícia", "Bia Fictícia"]);
  });

  it("recusa horário ocupado, bloqueado ou fora da janela", async () => {
    await createSession(db, userId, single(FIRST));
    await createBlock(db, userId, { date: FIRST, startHour: 18, endHour: 20, confirmedRefs: [] });
    await expect(createSession(db, userId, single(FIRST))).rejects.toMatchObject({ code: "slot_taken" });
    await expect(createSession(db, userId, single(FIRST, 18))).rejects.toMatchObject({ code: "slot_blocked" });
    await expect(createSession(db, userId, single(FIRST, 20))).rejects.toMatchObject({ code: "outside_window" });
    await expect(createSession(db, userId, single("2026-03-02"))).rejects.toMatchObject({ code: "outside_window" });
  });

  it("aceita avulsa sem aluno somente com descrição", async () => {
    await expect(createSession(db, userId, single(FIRST, 16, []))).rejects.toMatchObject({
      code: "participant_required",
    });
    const session = await createSession(db, userId, { ...single(FIRST, 16, []), description: "Reforço do 9º ano" });
    expect(session).toMatchObject({ description: "Reforço do 9º ano", students: [] });
  });

  it("remarca, troca alunos e libera o horário antigo", async () => {
    const { ref } = await createSession(db, userId, { ...single(FIRST), content: "Conditionals" });
    const moved = await updateSession(db, userId, ref, { date: SECOND, hour: 19, studentIds: [bia] });
    expect(moved).toMatchObject({ ref, date: SECOND, hour: 19, content: "Conditionals", students: [{ id: bia }] });
    expect(await slotStatus(db, userId, FIRST, 16)).toBe("free");
  });

  it("cancela, libera o horário e não aceita mais alterações", async () => {
    const { ref } = await createSession(db, userId, single(FIRST));
    await cancelSession(db, userId, ref);
    await cancelSession(db, userId, ref);
    const day = await getDay(db, userId, FIRST);
    expect(day.cancelled.map((session) => session.ref)).toEqual([ref]);
    expect(day.slots[0].status).toBe("free");
    await expect(updateSession(db, userId, ref, { hour: 17 })).rejects.toMatchObject({ code: "session_cancelled" });
  });

  it("desfaz o cancelamento só se o horário continuar livre", async () => {
    const { ref } = await createSession(db, userId, { ...single(FIRST), content: "Leitura" });
    await cancelSession(db, userId, ref);
    expect(await restoreSession(db, userId, ref)).toMatchObject({ status: "scheduled", content: "Leitura" });
    await cancelSession(db, userId, ref);
    await createSession(db, userId, single(FIRST, 16, [bia]));
    await expect(restoreSession(db, userId, ref)).rejects.toMatchObject({ code: "slot_taken" });
    const { id } = await createSeries(db, userId, weekly(FIRST, 1, 17));
    await createBlock(db, userId, { date: SECOND, ...FULL_DAY, confirmedRefs: [`${id}_${SECOND}`] });
    await expect(restoreSession(db, userId, `${id}_${SECOND}`)).rejects.toMatchObject({ code: "slot_blocked" });
  });

  it("aceita só uma de várias gravações simultâneas no mesmo horário", async () => {
    const attempts = [
      ...Array.from({ length: 4 }, () => createSession(db, userId, single(FIRST))),
      createSeries(db, userId, weekly()),
    ];
    const results = await Promise.allSettled(attempts);
    const failures = results.filter((result) => result.status === "rejected");
    expect(failures).toHaveLength(4);
    expect(failures.every(({ reason }) => reason.code === "slot_taken")).toBe(true);
  });
});

describe("apoio fixo", () => {
  it("repete toda semana ou a cada duas", async () => {
    await createSeries(db, userId, weekly());
    await createSeries(db, userId, weekly(FIRST, 2, 17));
    expect(await occupiedTuesdays(16)).toEqual(TUESDAYS);
    expect(await occupiedTuesdays(17)).toEqual([FIRST, THIRD, FIFTH]);
  });

  it("altera uma ocorrência sem mexer nas outras", async () => {
    const { id } = await createSeries(db, userId, weekly());
    await updateSession(db, userId, `${id}_${SECOND}`, { date: SECOND, hour: 18, content: "Leitura" });
    await cancelSession(db, userId, `${id}_${THIRD}`);
    expect(await occupiedTuesdays(16)).toEqual([FIRST, FOURTH, FIFTH]);
    expect(await sessionAt(db, userId, SECOND, 18)).toMatchObject({
      ref: `${id}_${SECOND}`,
      content: "Leitura",
      intervalWeeks: 1,
      students: [{ id: ana }],
    });
  });

  it("encontra a ocorrência remarcada para outra semana", async () => {
    const { id } = await createSeries(db, userId, weekly());
    const ref = `${id}_${SECOND}`;
    await updateSession(db, userId, ref, { date: "2026-03-18" });
    expect(await updateSession(db, userId, ref, { content: "Vocabulário" })).toMatchObject({
      date: "2026-03-18",
      content: "Vocabulário",
    });
    expect(await slotStatus(db, userId, SECOND, 16)).toBe("free");
  });

  it("encerra a partir de uma data sem apagar o que já foi editado", async () => {
    const { id } = await createSeries(db, userId, weekly());
    await updateSession(db, userId, `${id}_${FOURTH}`, { content: "Revisão" });
    expect(await endSeries(db, userId, id, THIRD)).toMatchObject({ endDate: "2026-03-16" });
    expect(await endSeries(db, userId, id, FIFTH)).toMatchObject({ endDate: "2026-03-16" });
    expect(await occupiedTuesdays()).toEqual([FIRST, SECOND]);
    expect((await getDay(db, userId, FOURTH)).cancelled).toMatchObject([{ content: "Revisão" }]);
    expect(await endSeries(db, userId, id, "2026-01-01")).toMatchObject({ endDate: "2026-03-02" });
    expect(await occupiedTuesdays()).toEqual([]);
  });

  it("recusa choque com monitoria futura ou outra recorrência", async () => {
    await createSession(db, userId, single(FOURTH));
    await expect(createSeries(db, userId, weekly())).rejects.toMatchObject({
      code: "slot_taken",
      details: { date: FOURTH, hour: 16 },
    });
    await createSeries(db, userId, weekly(FIRST, 2));
    await expect(createSeries(db, userId, weekly(THIRD, 2))).rejects.toMatchObject({ code: "slot_taken" });
    await expect(createSession(db, userId, single(FIFTH))).rejects.toMatchObject({ code: "slot_taken" });
  });

  it("alterna duas quinzenais no mesmo horário", async () => {
    await createSeries(db, userId, weekly(FIRST, 2));
    await createSeries(db, userId, weekly(SECOND, 2, 16, [bia]));
    expect(await occupiedTuesdays()).toEqual(TUESDAYS);
  });

  it("recusa ocorrência que não existe na recorrência", async () => {
    const { id } = await createSeries(db, userId, weekly(FIRST, 2));
    await expect(cancelSession(db, userId, `${id}_${SECOND}`)).rejects.toMatchObject({ code: "not_found" });
  });
});

describe("bloqueio", () => {
  it("é pulado sem mudar a alternância quinzenal", async () => {
    const block = await createBlock(db, userId, { date: THIRD, ...FULL_DAY, reason: "Feriado", confirmedRefs: [] });
    await createSeries(db, userId, weekly(FIRST, 2));
    expect(await occupiedTuesdays()).toEqual([FIRST, FIFTH]);
    expect((await getDay(db, userId, THIRD)).slots[0]).toEqual({ hour: 16, status: "blocked", reason: "Feriado" });
    expect(await listBlocks(db, userId, FIRST)).toEqual([block]);
    await deleteBlock(db, userId, block.id);
    expect(await occupiedTuesdays()).toEqual([FIRST, THIRD, FIFTH]);
  });

  it("só cancela monitorias confirmadas", async () => {
    const { id } = await createSeries(db, userId, weekly());
    const { ref } = await createSession(db, userId, single(FIRST, 17, [bia]));
    const outside = await createSession(db, userId, single(FIRST, 19, [bia]));
    const block = { date: FIRST, startHour: 16, endHour: 18 };
    const refs = [`${id}_${FIRST}`, ref];

    await expect(createBlock(db, userId, { ...block, confirmedRefs: [ref] })).rejects.toMatchObject({
      code: "confirmation_required",
      details: { sessions: [{ ref: refs[0] }, { ref: refs[1] }] },
    });
    expect((await getDay(db, userId, FIRST)).cancelled).toEqual([]);

    const created = await createBlock(db, userId, { ...block, confirmedRefs: refs });
    const day = await getDay(db, userId, FIRST);
    expect(day.slots.map(({ status }) => status)).toEqual(["blocked", "blocked", "free", "busy"]);
    expect(day.cancelled.map((session) => session.ref)).toEqual(refs);
    expect(await sessionAt(db, userId, FIRST, 19)).toMatchObject({ ref: outside.ref });

    await deleteBlock(db, userId, created.id);
    expect(await slotStatus(db, userId, FIRST, 16)).toBe("free");
    expect(await occupiedTuesdays()).toEqual([SECOND, THIRD, FOURTH, FIFTH]);
  });
});

describe("aluno", () => {
  it("é listado em ordem e pode ser alterado", async () => {
    await updateStudent(db, userId, ana, { fullName: "Zoé Fictícia", englishLevel: "B1" });
    expect((await listStudents(db, userId)).map(({ fullName }) => fullName)).toEqual(["Bia Fictícia", "Zoé Fictícia"]);
  });

  it("ao ser excluído, some da agenda sem afetar os outros", async () => {
    const alone = await createSeries(db, userId, weekly());
    await createSession(db, userId, single(FIRST, 17));
    const shared = await createSeries(db, userId, weekly(FIRST, 1, 18, [ana, bia]));
    await updateSession(db, userId, `${shared.id}_${SECOND}`, { studentIds: [ana], content: "Só da Ana" });
    await createSession(db, userId, single(FIRST, 19, [ana, bia]));

    await deleteStudent(db, userId, ana);

    expect(await occupiedTuesdays(16)).toEqual([]);
    expect(await slotStatus(db, userId, FIRST, 17)).toBe("free");
    expect(await occupiedTuesdays(18)).toEqual([FIRST, THIRD, FOURTH, FIFTH]);
    expect((await sessionAt(db, userId, FIRST, 19))?.students).toEqual([{ id: bia, fullName: "Bia Fictícia" }]);
    expect((await getDay(db, userId, SECOND)).cancelled).toMatchObject([{ content: null, students: [] }]);
    expect(await db.select().from(tutoringSeries).where(eq(tutoringSeries.id, alone.id))).toEqual([]);
    expect(await db.select().from(students).where(eq(students.id, ana))).toEqual([]);
  });
});

describe("duas contas", () => {
  it("não enxergam nem alteram dados uma da outra", async () => {
    const { ref } = await createSession(db, userId, single(FIRST));
    const series = await createSeries(db, userId, weekly(FIRST, 1, 17));
    const block = await createBlock(db, userId, { date: SECOND, startHour: 19, endHour: 20, confirmedRefs: [] });
    const before = await getWeek(db, userId, FIRST);

    const other = await createTeacher(db);
    expect((await getWeek(db, other, FIRST)).flatMap(({ slots }) => slots).every(({ status }) => status === "free")).toBe(true);
    expect(await listStudents(db, other)).toEqual([]);
    expect(await listBlocks(db, other, FIRST)).toEqual([]);

    const forbidden = [
      () => createSession(db, other, single(FIRST)),
      () => createSeries(db, other, weekly()),
      () => updateSession(db, other, ref, { hour: 18 }),
      () => cancelSession(db, other, `${series.id}_${FIRST}`),
      () => restoreSession(db, other, ref),
      () => endSeries(db, other, series.id, FIRST),
      () => deleteBlock(db, other, block.id),
      () => updateStudent(db, other, ana, { fullName: "Invasão" }),
      () => deleteStudent(db, other, ana),
    ];
    for (const attempt of forbidden) await expect(attempt()).rejects.toMatchObject({ code: "not_found" });

    expect(await getWeek(db, userId, FIRST)).toEqual(before);
    const [{ total }] = await db.select({ total: count() }).from(tutoringSessions).where(eq(tutoringSessions.userId, other));
    expect(total).toBe(0);
  });

  it("são separadas também pelo banco", async () => {
    const other = await createTeacher(db);
    const session = await createSession(db, userId, single(FIRST));
    const mixed = db.insert(sessionParticipants).values({ sessionId: session.ref, studentId: bia, userId: other });
    await expect(mixed).rejects.toMatchObject({ cause: { code: "23503" } });
  });
});
