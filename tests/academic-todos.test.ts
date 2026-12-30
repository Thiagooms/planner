import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDatabase } from "@/db/client";
import { getAcademicMonth, getAcademicWeek } from "@/modules/academic/agenda";
import { createCourse, deleteCourse } from "@/modules/academic/courses";
import { todoChangesInput, todoInput } from "@/modules/academic/inputs";
import { todos } from "@/modules/academic/schema";
import { createSemester, deleteSemester } from "@/modules/academic/semesters";
import { createTodo, deleteTodo, listTodos, updateTodo, type TodoInput } from "@/modules/academic/todos";
import { createTeacher } from "./support/professional";

const db = createDatabase(inject("databaseUrl"));
const [MONDAY, TUESDAY] = ["2026-03-02", "2026-03-03"];
const invalidTime = { code: "invalid_time" };
const notFound = { code: "not_found" };

let userId: string;
let semesterId: string;
let courseId: string;

const todo = (changes: Partial<TodoInput> = {}): TodoInput => ({
  text: "Fazer seminário",
  courseId: null,
  dueOn: MONDAY,
  startMinute: null,
  endMinute: null,
  details: null,
  isDone: false,
  ...changes,
});
const all = () => listTodos(db, userId);

beforeEach(async () => {
  userId = await createTeacher(db);
  const term = { name: "2026.1", startsOn: "2026-03-02", endsOn: "2026-07-10" };
  semesterId = (await createSemester(db, userId, term)).id;
  const course = { name: "Fonologia", code: "FON", professor: null, room: null, hue: "sky" as const };
  courseId = (await createCourse(db, userId, semesterId, { ...course, absenceLimit: null, schedules: [] })).id;
});

afterAll(() => db.$client.end());

describe("pendência", () => {
  it("aparece no dia dela, na semana e no mês, com ou sem disciplina", async () => {
    await createTodo(db, userId, todo({ courseId, startMinute: 840, endMinute: 900, details: "Em dupla" }));
    await createTodo(db, userId, todo({ text: "Ligar para a biblioteca" }));
    await createTodo(db, userId, todo({ text: "Sem dia", dueOn: null }));
    const [monday, tuesday] = await getAcademicWeek(db, userId, TUESDAY);
    expect(monday.todos).toMatchObject([
      { text: "Fazer seminário", course: { code: "FON" }, startMinute: 840, endMinute: 900, details: "Em dupla" },
      { text: "Ligar para a biblioteca", course: null, startMinute: null },
    ]);
    expect(tuesday.todos).toEqual([]);
    const month = await getAcademicMonth(db, userId, MONDAY);
    expect(month.flatMap((day) => day.todos)).toHaveLength(2);
    expect(await all()).toHaveLength(3);
  });

  it("ordena por dia e hora, com as concluídas no fim", async () => {
    const { id } = await createTodo(db, userId, todo({ text: "Feita" }));
    await updateTodo(db, userId, id, { isDone: true });
    await createTodo(db, userId, todo({ text: "Sem dia", dueOn: null }));
    await createTodo(db, userId, todo({ text: "Terça", dueOn: TUESDAY }));
    await createTodo(db, userId, todo({ text: "Dia todo" }));
    await createTodo(db, userId, todo({ text: "Às 14h", startMinute: 840 }));
    expect((await all()).map(({ text }) => text)).toEqual(["Às 14h", "Dia todo", "Terça", "Sem dia", "Feita"]);
  });

  it("aceita várias no mesmo dia e no mesmo horário", async () => {
    const timed = todo({ startMinute: 840, endMinute: 900 });
    await Promise.all([createTodo(db, userId, timed), createTodo(db, userId, timed), createTodo(db, userId, timed)]);
    expect(await all()).toHaveLength(3);
  });

  it("recusa horário sem dia, fim sem início e fim antes do início", async () => {
    const create = (changes: Partial<TodoInput>) => createTodo(db, userId, todo(changes));
    await expect(create({ dueOn: null, startMinute: 840 })).rejects.toMatchObject(invalidTime);
    await expect(create({ endMinute: 840 })).rejects.toMatchObject(invalidTime);
    await expect(create({ startMinute: 840, endMinute: 840 })).rejects.toMatchObject(invalidTime);
    const { id } = await create({ startMinute: 840, endMinute: 900 });
    await expect(updateTodo(db, userId, id, { dueOn: null })).rejects.toMatchObject(invalidTime);
    await expect(updateTodo(db, userId, id, { startMinute: null })).rejects.toMatchObject(invalidTime);
    await expect(updateTodo(db, userId, id, { startMinute: 900 })).rejects.toMatchObject(invalidTime);
    await updateTodo(db, userId, id, { dueOn: null, startMinute: null, endMinute: null });
    expect(await all()).toMatchObject([{ dueOn: null, startMinute: null, endMinute: null }]);
  });

  it("o banco também recusa horário sem dia e fim antes do início", async () => {
    const { id } = await createTodo(db, userId, todo({ startMinute: 840, endMinute: 900 }));
    const force = (changes: Partial<TodoInput>) => db.update(todos).set(changes).where(eq(todos.id, id));
    await expect(force({ dueOn: null })).rejects.toThrow();
    await expect(force({ startMinute: null })).rejects.toThrow();
    await expect(force({ endMinute: 840 })).rejects.toThrow();
    expect(await all()).toMatchObject([{ dueOn: MONDAY, startMinute: 840, endMinute: 900 }]);
  });

  it("altera só o que foi enviado", async () => {
    const { id } = await createTodo(db, userId, todo({ courseId, startMinute: 840, details: "Em dupla" }));
    await updateTodo(db, userId, id, todoChangesInput.parse({ isDone: true }));
    expect(await all()).toMatchObject([{ courseId, startMinute: 840, details: "Em dupla", isDone: true }]);
    await updateTodo(db, userId, id, todoChangesInput.parse({ courseId: null, details: " " }));
    expect(await all()).toMatchObject([{ courseId: null, course: null, details: null, isDone: true }]);
  });

  it("some com a disciplina ou o semestre; a geral continua", async () => {
    await createTodo(db, userId, todo({ courseId }));
    await createTodo(db, userId, todo({ text: "Geral" }));
    await deleteCourse(db, userId, courseId);
    expect((await all()).map(({ text }) => text)).toEqual(["Geral"]);
    await deleteSemester(db, userId, semesterId);
    expect(await all()).toHaveLength(1);
  });

  it("não é vista nem alterada por outra conta", async () => {
    const { id } = await createTodo(db, userId, todo());
    const stranger = await createTeacher(db);
    expect(await listTodos(db, stranger)).toEqual([]);
    await expect(createTodo(db, stranger, todo({ courseId }))).rejects.toMatchObject(notFound);
    await expect(updateTodo(db, stranger, id, { isDone: true })).rejects.toMatchObject(notFound);
    await expect(deleteTodo(db, stranger, id)).rejects.toMatchObject(notFound);
    await deleteTodo(db, userId, id);
    expect(await all()).toEqual([]);
  });

  it("limpa textos e recusa valores inválidos", () => {
    expect(todoInput.parse({ text: "  Ler  ", details: "  " })).toEqual(
      todo({ text: "Ler", dueOn: null }),
    );
    expect(todoInput.safeParse({ text: " " }).success).toBe(false);
    expect(todoInput.safeParse({ text: "A", dueOn: "2026-02-30" }).success).toBe(false);
    expect(todoInput.safeParse({ text: "A", startMinute: 1440 }).success).toBe(false);
    expect(todoChangesInput.safeParse({}).success).toBe(false);
  });
});
