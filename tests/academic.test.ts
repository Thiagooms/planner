import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDatabase } from "@/db/client";
import { getAcademicDay, getAcademicWeek } from "@/modules/academic/agenda";
import {
  createAssessment,
  deleteAssessment,
  listAssessments,
  updateAssessment,
  type AssessmentInput,
} from "@/modules/academic/assessments";
import { createCourse, deleteCourse, listCourses, updateCourse, type CourseInput } from "@/modules/academic/courses";
import { assessmentChangesInput, assessmentInput, courseInput, semesterInput } from "@/modules/academic/inputs";
import {
  countdownLabel,
  describeSchedule,
  pickSemester,
  runwayTo,
  suggestCode,
  suggestHue,
} from "@/modules/academic/presentation";
import { assessments, classSchedules, courses, noClassPeriods } from "@/modules/academic/schema";
import {
  addNoClassPeriod,
  createSemester,
  deleteNoClassPeriod,
  deleteSemester,
  listNoClassPeriods,
  listSemesters,
  updateSemester,
} from "@/modules/academic/semesters";
import { createTeacher } from "./support/professional";

const db = createDatabase(inject("databaseUrl"));
const TERM = { name: "2026.1", startsOn: "2026-03-02", endsOn: "2026-07-10" };
const [MONDAY, TUESDAY, NEXT_MONDAY] = ["2026-03-02", "2026-03-03", "2026-03-09"];
const NOT_FOUND = { code: "not_found" };

let userId: string;
let semesterId: string;

const course = (changes: Partial<CourseInput> = {}): CourseInput => ({
  name: "Fonologia",
  code: "FON",
  professor: "Helena",
  room: "204",
  hue: "sky",
  schedules: [{ weekday: 1, startMinute: 1150, endMinute: 1250 }],
  ...changes,
});
const add = async (changes: Partial<CourseInput> = {}) => (await createCourse(db, userId, semesterId, course(changes))).id;
const assessment = (courseId: string, changes: Partial<AssessmentInput> = {}): AssessmentInput => ({
  courseId,
  kind: "exam",
  title: "Prova 1",
  date: TUESDAY,
  startMinute: null,
  weight: 40,
  status: "pending",
  ...changes,
});
const classesOn = async (date: string) => (await getAcademicDay(db, userId, date)).classes.map(({ course: { code } }) => code);

beforeEach(async () => {
  userId = await createTeacher(db);
  semesterId = (await createSemester(db, userId, TERM)).id;
});

afterAll(() => db.$client.end());

describe("semestre", () => {
  it("recusa datas que se cruzam, inclusive ao editar", async () => {
    const overlapping = { name: "Férias", startsOn: "2026-07-10", endsOn: "2026-07-31" };
    await expect(createSemester(db, userId, overlapping)).rejects.toMatchObject({ code: "semester_overlap" });
    const next = await createSemester(db, userId, { ...overlapping, startsOn: "2026-07-11" });
    await expect(updateSemester(db, userId, next.id, overlapping)).rejects.toMatchObject({ code: "semester_overlap" });
    await updateSemester(db, userId, semesterId, { ...TERM, name: "Primeiro" });
    expect((await listSemesters(db, userId)).map(({ name }) => name)).toEqual(["Férias", "Primeiro"]);
  });

  it("aceita dias sem aula só dentro do semestre", async () => {
    const outside = { startsOn: "2026-07-10", endsOn: "2026-07-11", reason: null };
    await expect(addNoClassPeriod(db, userId, semesterId, outside)).rejects.toMatchObject({ code: "outside_semester" });
    const period = await addNoClassPeriod(db, userId, semesterId, { ...outside, endsOn: "2026-07-10" });
    expect(await listNoClassPeriods(db, userId, semesterId)).toHaveLength(1);
    await deleteNoClassPeriod(db, userId, period.id);
    expect(await listNoClassPeriods(db, userId, semesterId)).toEqual([]);
  });

  it("apaga tudo o que pertence a ele", async () => {
    await createAssessment(db, userId, assessment(await add()));
    await addNoClassPeriod(db, userId, semesterId, { startsOn: MONDAY, endsOn: MONDAY, reason: null });
    await deleteSemester(db, userId, semesterId);
    for (const table of [courses, classSchedules, assessments, noClassPeriods]) {
      expect(await db.$count(table, eq(table.userId, userId))).toBe(0);
    }
  });
});

describe("disciplina", () => {
  it("guarda, altera os horários e exclui", async () => {
    const id = await add();
    const schedules = [
      { weekday: 3, startMinute: 480, endMinute: 570 },
      { weekday: 1, startMinute: 600, endMinute: 690 },
    ];
    await updateCourse(db, userId, id, course({ name: "Fonologia do Inglês", schedules }));
    const [saved] = await listCourses(db, userId, [semesterId]);
    expect(saved).toMatchObject({ id, semesterId, name: "Fonologia do Inglês", schedules: [schedules[1], schedules[0]] });
    await deleteCourse(db, userId, id);
    expect(await listCourses(db, userId, [semesterId])).toEqual([]);
  });

  it("não repete a sigla no mesmo semestre", async () => {
    await add();
    await expect(add()).rejects.toMatchObject({ code: "code_taken" });
    const didactics = await add({ code: "DID" });
    await expect(updateCourse(db, userId, didactics, course())).rejects.toMatchObject({ code: "code_taken" });
    const next = await createSemester(db, userId, { name: "2026.2", startsOn: "2026-08-03", endsOn: "2026-12-18" });
    await expect(createCourse(db, userId, next.id, course())).resolves.toBeDefined();
  });
});

describe("agenda da graduação", () => {
  it("mostra as aulas do dia em ordem, só dentro do semestre", async () => {
    await add();
    await add({ code: "DID", schedules: [{ weekday: 1, startMinute: 480, endMinute: 570 }] });
    expect(await classesOn(MONDAY)).toEqual(["DID", "FON"]);
    expect(await classesOn(TUESDAY)).toEqual([]);
    expect(await classesOn("2026-02-23")).toEqual([]);
    expect(await classesOn("2026-07-13")).toEqual([]);
  });

  it("dia sem aula tira as aulas e mantém as avaliações", async () => {
    const id = await add();
    await createAssessment(db, userId, assessment(id, { date: MONDAY }));
    await addNoClassPeriod(db, userId, semesterId, { startsOn: MONDAY, endsOn: TUESDAY, reason: "Recesso" });
    const [monday, tuesday, wednesday] = await getAcademicWeek(db, userId, TUESDAY);
    expect(monday).toMatchObject({ classes: [], noClass: { reason: "Recesso" }, assessments: [{ title: "Prova 1" }] });
    expect([tuesday.noClass, wednesday.noClass]).toEqual([{ reason: "Recesso" }, null]);
    expect(await classesOn(NEXT_MONDAY)).toEqual(["FON"]);
  });

  it("monta a semana que cruza dois semestres", async () => {
    await add({ schedules: [{ weekday: 5, startMinute: 480, endMinute: 570 }] });
    const next = await createSemester(db, userId, { name: "Verão", startsOn: "2026-07-11", endsOn: "2026-07-31" });
    const saturday = [6, 5].map((weekday) => ({ weekday, startMinute: 480, endMinute: 570 }));
    await createCourse(db, userId, next.id, course({ code: "VER", schedules: saturday }));
    const week = await getAcademicWeek(db, userId, "2026-07-10");
    expect(week.map(({ classes }) => classes.map((item) => item.course.code))).toEqual([
      [], [], [], [], ["FON"], ["VER"], [],
    ]);
  });
});

describe("avaliações", () => {
  it("lista por data e hora, com filtros", async () => {
    const id = await add();
    const create = (changes: Partial<AssessmentInput>) => createAssessment(db, userId, assessment(id, changes));
    await create({ title: "Sem hora" });
    await create({ title: "À noite", startMinute: 1140 });
    await create({ title: "Ensaio", kind: "assignment", date: NEXT_MONDAY });
    const past = await create({ title: "Antiga", date: MONDAY });
    await updateAssessment(db, userId, past.id, { status: "completed" });
    const titles = async (filter: Parameters<typeof listAssessments>[2]) =>
      (await listAssessments(db, userId, filter)).map(({ title }) => title);
    expect(await titles({ semesterId })).toEqual(["Antiga", "À noite", "Sem hora", "Ensaio"]);
    expect(await titles({ from: TUESDAY, status: "pending" })).toEqual(["À noite", "Sem hora", "Ensaio"]);
    expect(await titles({ to: TUESDAY, status: "pending" })).toEqual(["À noite", "Sem hora"]);
    expect(await titles({ semesterId: crypto.randomUUID() })).toEqual([]);
    await deleteAssessment(db, userId, past.id);
    expect(await titles({ semesterId })).toHaveLength(3);
  });
});

describe("isolamento entre usuários", () => {
  it("não lê nem altera dados de outra pessoa", async () => {
    const courseId = await add();
    const { id: assessmentId } = await createAssessment(db, userId, assessment(courseId));
    const period = await addNoClassPeriod(db, userId, semesterId, { startsOn: MONDAY, endsOn: MONDAY, reason: null });
    const stranger = await createTeacher(db);
    const attempts = [
      updateSemester(db, stranger, semesterId, TERM),
      deleteSemester(db, stranger, semesterId),
      addNoClassPeriod(db, stranger, semesterId, { startsOn: MONDAY, endsOn: MONDAY, reason: null }),
      deleteNoClassPeriod(db, stranger, period.id),
      createCourse(db, stranger, semesterId, course({ code: "XYZ" })),
      updateCourse(db, stranger, courseId, course()),
      deleteCourse(db, stranger, courseId),
      createAssessment(db, stranger, assessment(courseId)),
      updateAssessment(db, stranger, assessmentId, { status: "completed" }),
      deleteAssessment(db, stranger, assessmentId),
    ];
    for (const attempt of await Promise.allSettled(attempts)) {
      expect(attempt).toMatchObject({ status: "rejected", reason: NOT_FOUND });
    }
    expect(await listSemesters(db, stranger)).toEqual([]);
    expect(await listCourses(db, stranger, [semesterId])).toEqual([]);
    expect(await listAssessments(db, stranger, {})).toEqual([]);
    expect(await getAcademicDay(db, stranger, MONDAY)).toMatchObject({ classes: [], assessments: [], noClass: null });

    const own = await createSemester(db, stranger, TERM);
    const { id: ownCourse } = await createCourse(db, stranger, own.id, course());
    const { id: ownAssessment } = await createAssessment(db, stranger, assessment(ownCourse));
    await expect(updateAssessment(db, stranger, ownAssessment, { courseId })).rejects.toMatchObject(NOT_FOUND);
  });
});

describe("entradas", () => {
  const time = (weekday: number, startMinute: number, endMinute: number) => ({ weekday, startMinute, endMinute });
  const base = { name: "Didática", code: "did", hue: "moss" };

  it("normaliza a disciplina e recusa horários inválidos", () => {
    expect(courseInput.parse({ ...base, professor: " " })).toMatchObject({ code: "DID", professor: null, schedules: [] });
    const accepts = (schedules: object[]) => courseInput.safeParse({ ...base, schedules }).success;
    expect(accepts([time(1, 480, 570), time(1, 570, 660)])).toBe(true);
    expect(accepts([time(1, 480, 570), time(1, 569, 660)])).toBe(false);
    expect(accepts([time(1, 570, 570)])).toBe(false);
    expect(["D-1", "DI", "DIDA"].some((code) => courseInput.safeParse({ ...base, code }).success)).toBe(false);
  });

  it("recusa semestre invertido, peso fora da faixa e alteração vazia", () => {
    expect(semesterInput.safeParse({ ...TERM, endsOn: "2026-03-01" }).success).toBe(false);
    const exam = { courseId: crypto.randomUUID(), kind: "exam", title: "P1", date: TUESDAY };
    expect(assessmentInput.parse(exam)).toMatchObject({ weight: null, startMinute: null, status: "pending" });
    expect([0, 101, 1.5].map((weight) => assessmentInput.safeParse({ ...exam, weight }).success)).toEqual([false, false, false]);
    expect(assessmentChangesInput.safeParse({}).success).toBe(false);
    expect(assessmentChangesInput.parse({ status: "completed" })).toEqual({ status: "completed" });
  });
});

describe("apresentação", () => {
  it("escolhe o semestre atual, o próximo ou o último", () => {
    const [first, second] = [TERM, { name: "2026.2", startsOn: "2026-08-03", endsOn: "2026-12-18" }];
    const pick = (today: string) => pickSemester([second, first], today)?.name;
    expect(["2026-01-10", "2026-07-10", "2026-07-20", "2027-01-01"].map(pick)).toEqual([
      "2026.1", "2026.1", "2026.2", "2026.2",
    ]);
    expect(pickSemester([], TUESDAY)).toBeUndefined();
  });

  it("conta os dias e monta a régua dos últimos sete", () => {
    expect([TUESDAY, "2026-03-04", NEXT_MONDAY].map((date) => countdownLabel(date, TUESDAY))).toEqual([
      "Hoje", "Amanhã", "6 dias",
    ]);
    expect(runwayTo(NEXT_MONDAY, TUESDAY)).toHaveLength(7);
    expect(runwayTo(NEXT_MONDAY, TUESDAY)[0]).toBe(TUESDAY);
    expect(runwayTo("2026-03-10", TUESDAY)).toEqual([]);
  });

  it("sugere sigla e cor livres e descreve os horários", () => {
    expect(suggestCode("Didática", [])).toBe("DID");
    expect(suggestCode("Literatura Inglesa", ["LIT"])).toBe("LII");
    expect(suggestCode("A Ética", [])).toBe("ETI");
    expect(suggestCode("TI Aplicada", [])).toBe("TIA");
    expect(suggestCode("TI", [])).toBe("");
    expect(suggestCode("", [])).toBe("");
    expect(suggestHue(["sky", "moss"])).toBe("rose");
    expect(suggestHue(["sky", "moss", "rose", "plum", "clay", "indigo", "sky"])).toBe("moss");
    expect(describeSchedule(course().schedules[0])).toBe("Segunda, das 19h10 às 20h50");
  });
});
