import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDatabase } from "@/db/client";
import { createBlock } from "@/modules/professional/blocks";
import { addMaterial, deleteMaterial, updateMaterial } from "@/modules/professional/materials";
import { addTopics, deleteTopic, getStudentPlan, pushTopic, undoPush, updateTopic } from "@/modules/professional/plans";
import { plannedContent } from "@/modules/professional/planned-content";
import { deleteRecord, saveRecord } from "@/modules/professional/records";
import { planTopics, sessionMaterials, studentPlans } from "@/modules/professional/schema";
import { createSeries } from "@/modules/professional/series";
import { cancelSession, createSession, restoreSession, updateSession } from "@/modules/professional/sessions";
import { deleteStudent } from "@/modules/professional/students";
import { createTeacher, createTestStudent, sessionAt } from "./support/professional";

const db = createDatabase(inject("databaseUrl"));
const [FIRST, SECOND, THIRD, FOURTH] = ["2026-03-03", "2026-03-10", "2026-03-17", "2026-03-24"];
const DONE = { outcome: "completed" as const, absentStudentIds: [], activities: [] };

let userId: string;
let ana: string;
let bia: string;

const series = async (studentIds = [ana], endDate: string | null = null, hour = 16) =>
  (
    await createSeries(db, userId, {
      kind: "fixed_support",
      startDate: FIRST,
      endDate,
      hour,
      intervalWeeks: 1,
      studentIds,
    })
  ).id;
const session = async (studentIds: string[], date: string, content: string | null = null, hour = 16) =>
  (await createSession(db, userId, { date, hour, kind: "makeup", studentIds, content })).ref;
const add = (titles: string[], studentId = ana) => addTopics(db, userId, studentId, titles, FIRST);
const push = (ref: string, confirmedRefs: string[] = [], studentId = ana) =>
  pushTopic(db, userId, studentId, ref, confirmedRefs, FIRST);
const planOf = async (studentId = ana, today = FIRST) => {
  const { completed, slots, undated } = await getStudentPlan(db, userId, studentId, today);
  return {
    completed: completed.map(({ date, title }) => [date, title]),
    slots: slots.map(({ session: { date }, status, topic }) => [date, topic?.title ?? status]),
    undated: undated.map(({ title }) => title),
  };
};
const contentOn = async (date: string, hour = 16) => {
  const occurrence = await sessionAt(db, userId, date, hour);
  return occurrence && plannedContent(occurrence);
};

beforeEach(async () => {
  userId = await createTeacher(db);
  ana = await createTestStudent(db, userId, "Ana Fictícia");
  bia = await createTestStudent(db, userId, "Bia Fictícia");
});

afterAll(() => db.$client.end());

describe("plano do aluno", () => {
  it("distribui os conteúdos pelas próximas monitorias e mostra o que ficou sem data", async () => {
    await series([ana], SECOND);
    await add(["A", "B"]);
    await add(["C"]);
    expect(await planOf()).toEqual({
      completed: [],
      slots: [
        [FIRST, "A"],
        [SECOND, "B"],
      ],
      undated: ["C"],
    });
    expect(await contentOn(SECOND)).toBe("B");
  });

  it("empurra como no exemplo da regra e desfaz", async () => {
    const id = await series([ana], THIRD);
    await add(["A", "B", "C"]);
    await push(`${id}_${SECOND}`);
    await push(`${id}_${SECOND}`);
    expect(await planOf()).toMatchObject({
      slots: [
        [FIRST, "A"],
        [SECOND, "skipped"],
        [THIRD, "B"],
      ],
      undated: ["C"],
    });
    expect(await contentOn(SECOND)).toBeNull();
    await undoPush(db, userId, ana, `${id}_${SECOND}`);
    expect((await planOf()).slots).toEqual([
      [FIRST, "A"],
      [SECOND, "B"],
      [THIRD, "C"],
    ]);
  });

  it("mantém o espaço livre visível quando o conteúdo empurrado fica sem data", async () => {
    const ref = await session([ana], FIRST);
    await add(["A"]);
    await push(ref);
    expect(await planOf()).toMatchObject({ slots: [[FIRST, "skipped"]], undated: ["A"] });
    await expect(push(await session([ana], SECOND, "Prova"))).rejects.toMatchObject({ code: "nothing_to_push" });
  });

  it("passa o conteúdo adiante quando a monitoria é cancelada, bloqueada ou tem conteúdo próprio", async () => {
    const id = await series();
    await add(["A", "B"]);
    await cancelSession(db, userId, `${id}_${FIRST}`);
    await createBlock(db, userId, { date: SECOND, startHour: 0, endHour: 24, confirmedRefs: [`${id}_${SECOND}`] });
    await updateSession(db, userId, `${id}_${THIRD}`, { content: "Prova" });
    expect((await planOf()).slots).toEqual([
      [THIRD, "own_content"],
      [FOURTH, "A"],
      ["2026-03-31", "B"],
    ]);
    await restoreSession(db, userId, `${id}_${FIRST}`);
    expect((await planOf()).slots[0]).toEqual([FIRST, "A"]);
  });

  it("não perde o espaço livre ao editar ou remarcar a monitoria", async () => {
    const ref = await session([ana], FIRST);
    await session([ana], THIRD);
    await add(["A"]);
    await push(ref);
    await updateSession(db, userId, ref, { date: SECOND, studentIds: [ana] });
    expect((await planOf()).slots).toEqual([
      [SECOND, "skipped"],
      [THIRD, "A"],
    ]);
  });

  it("dá baixa ao registrar e devolve ao plano ao desfazer", async () => {
    const id = await series([ana], THIRD);
    await add(["A", "B"]);
    const recorded = await saveRecord(db, userId, `${id}_${FIRST}`, DONE, FIRST);
    expect(recorded.record?.workedContent).toBe("A");
    expect(await planOf()).toMatchObject({ completed: [[FIRST, "A"]], slots: [[SECOND, "B"]] });
    expect((await sessionAt(db, userId, FIRST, 16))?.planned).toMatchObject([{ title: "A" }]);

    await saveRecord(db, userId, `${id}_${FIRST}`, { ...DONE, workedContent: "A, parte 1", completesPlan: false }, FIRST);
    expect(await planOf()).toMatchObject({ completed: [], slots: [[SECOND, "A"], [THIRD, "B"]] });

    await deleteRecord(db, userId, `${id}_${FIRST}`);
    expect((await planOf()).slots).toEqual([
      [FIRST, "A"],
      [SECOND, "B"],
    ]);
  });

  it("mantém o mesmo conteúdo ao corrigir um registro antigo", async () => {
    const id = await series();
    await add(["A", "B", "C"]);
    await saveRecord(db, userId, `${id}_${FIRST}`, DONE, SECOND);
    await saveRecord(db, userId, `${id}_${SECOND}`, DONE, SECOND);
    await saveRecord(db, userId, `${id}_${FIRST}`, { ...DONE, notes: "Foi bem" }, SECOND);
    expect((await planOf()).completed).toEqual([
      [FIRST, "A"],
      [SECOND, "B"],
    ]);
  });

  it("volta para a data certa mesmo se o plano recomeçou depois", async () => {
    const id = await series();
    await add(["A"]);
    await saveRecord(db, userId, `${id}_${FIRST}`, DONE, FIRST);
    await addTopics(db, userId, ana, ["B"], THIRD);
    expect((await planOf(ana, THIRD)).slots).toEqual([[THIRD, "B"]]);
    await deleteRecord(db, userId, `${id}_${FIRST}`);
    expect((await planOf(ana, THIRD)).slots[0]).toEqual([FIRST, "A"]);
  });

  it("falta não dá baixa, e quem faltou à monitoria compartilhada continua com o conteúdo", async () => {
    const id = await series([ana, bia]);
    await add(["A"]);
    await add(["X"], bia);
    expect(await contentOn(FIRST)).toBe("A; X");
    await saveRecord(db, userId, `${id}_${FIRST}`, { ...DONE, outcome: "missed" }, SECOND);
    await saveRecord(db, userId, `${id}_${SECOND}`, { ...DONE, absentStudentIds: [bia] }, SECOND);
    expect((await planOf()).completed).toEqual([[SECOND, "A"]]);
    expect(await planOf(bia)).toMatchObject({ completed: [], slots: [[THIRD, "X"]] });
  });

  it("pede confirmação quando empurrar muda monitoria com outros alunos", async () => {
    const own = await session([ana], FIRST);
    const shared = await session([ana, bia], SECOND);
    await add(["A", "B"]);
    await add(["X"], bia);
    await expect(push(own)).rejects.toMatchObject({
      code: "confirmation_required",
      details: { sessions: [{ ref: shared }] },
    });
    expect((await planOf()).slots[0]).toEqual([FIRST, "A"]);
    await push(own, [shared]);
    expect(await planOf()).toMatchObject({ slots: [[FIRST, "skipped"], [SECOND, "A"]], undated: ["B"] });
    expect((await planOf(bia)).slots).toEqual([[SECOND, "X"]]);
  });

  it("reordena, renomeia e remove conteúdos pendentes", async () => {
    await add(["A", "B", "C"]);
    const [, , c] = (await getStudentPlan(db, userId, ana, FIRST)).undated;
    await updateTopic(db, userId, c.id, { position: 1, title: "C2" });
    expect((await planOf()).undated).toEqual(["C2", "A", "B"]);
    await updateTopic(db, userId, c.id, { position: 2 });
    await add(["D"]);
    expect((await planOf()).undated).toEqual(["A", "C2", "B", "D"]);
    await deleteTopic(db, userId, c.id);
    expect((await planOf()).undated).toEqual(["A", "B", "D"]);
  });

  it("não altera conteúdo já trabalhado e limita o tamanho do plano", async () => {
    const ref = await session([ana], FIRST);
    await add(["A"]);
    await saveRecord(db, userId, ref, DONE, FIRST);
    const [topic] = (await getStudentPlan(db, userId, ana, FIRST)).completed;
    await expect(deleteTopic(db, userId, topic.id)).rejects.toMatchObject({ code: "not_found" });
    await expect(add(Array.from({ length: 101 }, (_, index) => `T${index}`))).rejects.toMatchObject({ code: "plan_full" });
  });

  it("isola os planos por usuário e apaga o plano com o aluno", async () => {
    const ref = await session([ana, bia], FIRST);
    await add(["A"]);
    await saveRecord(db, userId, ref, DONE, FIRST);
    await add(["B"]);
    const [topic] = (await getStudentPlan(db, userId, ana, FIRST)).undated;
    const stranger = await createTeacher(db);
    await expect(getStudentPlan(db, stranger, ana, FIRST)).rejects.toMatchObject({ code: "not_found" });
    await expect(addTopics(db, stranger, ana, ["Z"], FIRST)).rejects.toMatchObject({ code: "not_found" });
    await expect(deleteTopic(db, stranger, topic.id)).rejects.toMatchObject({ code: "not_found" });
    await expect(pushTopic(db, stranger, ana, ref, [], FIRST)).rejects.toMatchObject({ code: "not_found" });

    await deleteStudent(db, userId, ana);
    expect(await db.$count(planTopics, eq(planTopics.userId, userId))).toBe(0);
    expect(await db.$count(studentPlans, eq(studentPlans.userId, userId))).toBe(0);
  });
});

describe("materiais da monitoria", () => {
  const input = { label: "Imprimir o texto", url: null };

  it("anexa a uma ocorrência da recorrência sem afetar as outras", async () => {
    const id = await series();
    const material = await addMaterial(db, userId, `${id}_${SECOND}`, input);
    await addMaterial(db, userId, `${id}_${SECOND}`, { label: "Áudio", url: "https://example.com/audio" });
    await updateMaterial(db, userId, material.id, { isReady: true });
    expect((await sessionAt(db, userId, SECOND, 16))?.materials).toMatchObject([
      { label: "Imprimir o texto", url: null, isReady: true },
      { label: "Áudio", url: "https://example.com/audio", isReady: false },
    ]);
    expect((await sessionAt(db, userId, THIRD, 16))?.materials).toEqual([]);
    await deleteMaterial(db, userId, material.id);
    expect((await sessionAt(db, userId, SECOND, 16))?.materials).toHaveLength(1);
  });

  it("recusa monitoria cancelada, link inseguro no banco e outro usuário", async () => {
    const ref = await session([ana], FIRST);
    const material = await addMaterial(db, userId, ref, input);
    await expect(addMaterial(db, userId, ref, { label: "X", url: "javascript:alert(1)" })).rejects.toThrow();
    const stranger = await createTeacher(db);
    await expect(addMaterial(db, stranger, ref, input)).rejects.toMatchObject({ code: "not_found" });
    await expect(updateMaterial(db, stranger, material.id, { isReady: true })).rejects.toMatchObject({ code: "not_found" });
    await expect(deleteMaterial(db, stranger, material.id)).rejects.toMatchObject({ code: "not_found" });
    await cancelSession(db, userId, ref);
    await expect(addMaterial(db, userId, ref, input)).rejects.toMatchObject({ code: "session_cancelled" });
  });

  it("some com a monitoria do aluno excluído", async () => {
    const id = await series();
    await addMaterial(db, userId, `${id}_${FIRST}`, input);
    await deleteStudent(db, userId, ana);
    expect(await db.$count(sessionMaterials, eq(sessionMaterials.userId, userId))).toBe(0);
  });
});
