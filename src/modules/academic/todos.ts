import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { withUserLock } from "@/modules/identity/user-lock";
import type { CourseLabel } from "./assessments";
import { requireCourse } from "./courses";
import { courses, todos } from "./schema";

export type TodoInput = {
  text: string;
  courseId: string | null;
  dueOn: IsoDate | null;
  startMinute: number | null;
  endMinute: number | null;
  details: string | null;
  isDone: boolean;
};
export type AcademicTodo = TodoInput & { id: string; course: CourseLabel | null };

const ownTodo = (userId: string, todoId: string) => and(eq(todos.userId, userId), eq(todos.id, todoId));
const todoNotFound = () => new DomainError("not_found", "Pendência não encontrada.");

const inputColumns = {
  text: todos.text,
  courseId: todos.courseId,
  dueOn: todos.dueOn,
  startMinute: todos.startMinute,
  endMinute: todos.endMinute,
  details: todos.details,
  isDone: todos.isDone,
};

export function listTodos(
  db: Queryable,
  userId: string,
  { from, to }: { from?: IsoDate; to?: IsoDate } = {},
): Promise<AcademicTodo[]> {
  return db
    .select({
      id: todos.id,
      ...inputColumns,
      course: { name: courses.name, code: courses.code, hue: courses.hue },
    })
    .from(todos)
    .leftJoin(courses, eq(courses.id, todos.courseId))
    .where(
      and(
        eq(todos.userId, userId),
        from ? gte(todos.dueOn, from) : undefined,
        to ? lte(todos.dueOn, to) : undefined,
      ),
    )
    .orderBy(
      asc(todos.isDone),
      sql`${todos.dueOn} asc nulls last`,
      sql`${todos.startMinute} asc nulls last`,
      asc(todos.createdAt),
      asc(todos.id),
    );
}

export async function createTodo(db: Queryable, userId: string, input: TodoInput): Promise<{ id: string }> {
  await assertValid(db, userId, input);
  const [todo] = await db
    .insert(todos)
    .values({ ...input, userId })
    .returning({ id: todos.id });
  return todo;
}

export function updateTodo(
  db: Database,
  userId: string,
  todoId: string,
  changes: Partial<TodoInput>,
): Promise<{ id: string }> {
  return withUserLock(db, userId, async (tx) => {
    const [current] = await tx.select(inputColumns).from(todos).where(ownTodo(userId, todoId));
    if (!current) throw todoNotFound();
    const changed = { ...current, ...changes };
    await assertValid(tx, userId, changed);
    await tx.update(todos).set(changed).where(ownTodo(userId, todoId));
    return { id: todoId };
  });
}

export async function deleteTodo(db: Queryable, userId: string, todoId: string) {
  const deleted = await db.delete(todos).where(ownTodo(userId, todoId)).returning({ id: todos.id });
  if (deleted.length === 0) throw todoNotFound();
}

async function assertValid(db: Queryable, userId: string, todo: TodoInput) {
  const { courseId, dueOn, startMinute, endMinute } = todo;
  if (startMinute !== null && dueOn === null) {
    throw new DomainError("invalid_time", "Escolha o dia para usar um horário.");
  }
  if (endMinute !== null && startMinute === null) {
    throw new DomainError("invalid_time", "Informe a hora de início.");
  }
  if (startMinute !== null && endMinute !== null && endMinute <= startMinute) {
    throw new DomainError("invalid_time", "O fim precisa ser depois do início.");
  }
  if (courseId) await requireCourse(db, userId, courseId);
}
