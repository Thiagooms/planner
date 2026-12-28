import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDatabase } from "@/db/client";
import { getAcademicMonth, getAcademicWeek } from "@/modules/academic/agenda";
import { createAssessment, deleteAssessment, updateAssessment, type AssessmentInput } from "@/modules/academic/assessments";
import { createCourse, deleteCourse } from "@/modules/academic/courses";
import { studyBlockChangesInput, studyBlockInput } from "@/modules/academic/inputs";
import { createSemester, deleteSemester } from "@/modules/academic/semesters";
import {
  createStudyBlock,
  deleteStudyBlock,
  listStudyBlocks,
  updateStudyBlock,
  type StudyBlockInput,
} from "@/modules/academic/study-blocks";
import { createTeacher } from "./support/professional";

const db = createDatabase(inject("databaseUrl"));
const [MONDAY, TUESDAY] = ["2026-03-02", "2026-03-03"];

let userId: string;
let semesterId: string;
let courseId: string;
let otherCourseId: string;

const addCourse = async (name: string, code: string) =>
  (
    await createCourse(db, userId, semesterId, {
      name,
      code,
      professor: null,
      room: null,
      hue: "sky",
      absenceLimit: null,
      schedules: [{ weekday: 1, startMinute: 480, endMinute: 570 }],
    })
  ).id;
const exam = (changes: Partial<AssessmentInput> = {}): AssessmentInput => ({
  courseId,
  kind: "exam",
  title: "Prova 1",
  date: "2026-03-10",
  startMinute: null,
  weight: null,
  status: "pending",
  grade: null,
  ...changes,
});
const block = (changes: Partial<StudyBlockInput> = {}): StudyBlockInput => ({
  courseId,
  assessmentId: null,
  date: MONDAY,
  startMinute: 840,
  endMinute: 900,
  ...changes,
});
const all = () => listStudyBlocks(db, userId, {});

beforeEach(async () => {
  userId = await createTeacher(db);
  const term = { name: "2026.1", startsOn: "2026-03-02", endsOn: "2026-07-10" };
  semesterId = (await createSemester(db, userId, term)).id;
  courseId = await addCourse("Fonologia", "FON");
  otherCourseId = await addCourse("Sintaxe", "SIN");
});

afterAll(() => db.$client.end());

describe("bloco de estudo", () => {
  it("aparece na semana e no mês com a disciplina e a avaliação", async () => {
    const { id: assessmentId } = await createAssessment(db, userId, exam());
    await createStudyBlock(db, userId, block({ assessmentId }));
    const [monday, tuesday] = await getAcademicWeek(db, userId, TUESDAY);
    expect(monday.studyBlocks).toMatchObject([
      { startMinute: 840, endMinute: 900, course: { code: "FON" }, assessmentTitle: "Prova 1" },
    ]);
    expect(monday.classes).toHaveLength(2);
    expect(tuesday.studyBlocks).toEqual([]);
    const month = await getAcademicMonth(db, userId, "2026-03-20");
    expect(month.filter(({ studyBlocks }) => studyBlocks.length > 0).map(({ date }) => date)).toEqual([MONDAY]);
    expect(month.filter(({ assessments }) => assessments.length > 0).map(({ date }) => date)).toEqual(["2026-03-10"]);
  });

  it("não cruza outro bloco do mesmo dia, inclusive ao editar", async () => {
    const { id } = await createStudyBlock(db, userId, block());
    const overlapping = block({ courseId: otherCourseId, startMinute: 870, endMinute: 930 });
    await expect(createStudyBlock(db, userId, overlapping)).rejects.toMatchObject({ code: "study_overlap" });
    const next = await createStudyBlock(db, userId, { ...overlapping, startMinute: 900 });
    await expect(updateStudyBlock(db, userId, next.id, { startMinute: 899 })).rejects.toMatchObject({
      code: "study_overlap",
    });
    await updateStudyBlock(db, userId, id, { endMinute: 890 });
    await createStudyBlock(db, userId, { ...overlapping, date: TUESDAY });
    expect((await all()).map(({ date, startMinute, endMinute }) => [date, startMinute, endMinute])).toEqual([
      [MONDAY, 840, 890],
      [MONDAY, 900, 930],
      [TUESDAY, 870, 930],
    ]);
  });

  it("recusa fim antes do início", async () => {
    expect(studyBlockInput.safeParse({ courseId, date: MONDAY, startMinute: 600, endMinute: 600 }).success).toBe(false);
    expect(studyBlockChangesInput.safeParse({}).success).toBe(false);
    const { id } = await createStudyBlock(db, userId, block());
    await expect(updateStudyBlock(db, userId, id, { endMinute: 800 })).rejects.toMatchObject({ code: "invalid_time" });
  });

  it("só aceita avaliação da mesma disciplina", async () => {
    const { id: assessmentId } = await createAssessment(db, userId, exam());
    const mismatched = block({ courseId: otherCourseId, assessmentId });
    await expect(createStudyBlock(db, userId, mismatched)).rejects.toMatchObject({ code: "not_found" });
    const { id } = await createStudyBlock(db, userId, block({ assessmentId }));
    await expect(updateStudyBlock(db, userId, id, { courseId: otherCourseId })).rejects.toMatchObject({
      code: "not_found",
    });
  });

  it("acompanha a avaliação que muda de disciplina", async () => {
    const { id: assessmentId } = await createAssessment(db, userId, exam());
    await createStudyBlock(db, userId, block({ assessmentId }));
    await updateAssessment(db, userId, assessmentId, { courseId: otherCourseId });
    expect(await all()).toMatchObject([{ courseId: otherCourseId, course: { code: "SIN" }, assessmentId }]);
  });

  it("fica sem avaliação quando ela é excluída e pode ser religado", async () => {
    const { id: assessmentId } = await createAssessment(db, userId, exam());
    const { id } = await createStudyBlock(db, userId, block({ assessmentId }));
    expect(await deleteAssessment(db, userId, assessmentId)).toEqual({ studyBlockIds: [id] });
    expect(await all()).toMatchObject([{ id, assessmentId: null, assessmentTitle: null }]);
    const restored = await createAssessment(db, userId, exam());
    await updateStudyBlock(db, userId, id, { assessmentId: restored.id });
    expect(await listStudyBlocks(db, userId, { assessmentId: restored.id })).toHaveLength(1);
  });

  it("some com a disciplina e com o semestre, mesmo ligado a uma avaliação", async () => {
    const { id: assessmentId } = await createAssessment(db, userId, exam());
    await createStudyBlock(db, userId, block({ assessmentId }));
    await deleteCourse(db, userId, courseId);
    expect(await all()).toEqual([]);
    await createStudyBlock(db, userId, block({ courseId: otherCourseId }));
    await deleteSemester(db, userId, semesterId);
    expect(await all()).toEqual([]);
  });

  it("não é visto nem alterado por outra conta", async () => {
    const { id: assessmentId } = await createAssessment(db, userId, exam());
    const { id } = await createStudyBlock(db, userId, block());
    const stranger = await createTeacher(db);
    const notFound = { code: "not_found" };
    expect(await listStudyBlocks(db, stranger, {})).toEqual([]);
    await expect(createStudyBlock(db, stranger, block())).rejects.toMatchObject(notFound);
    await expect(updateStudyBlock(db, stranger, id, { date: TUESDAY })).rejects.toMatchObject(notFound);
    await expect(deleteStudyBlock(db, stranger, id)).rejects.toMatchObject(notFound);
    await expect(deleteAssessment(db, stranger, assessmentId)).rejects.toMatchObject(notFound);
    await deleteStudyBlock(db, userId, id);
    expect(await all()).toEqual([]);
  });
});
