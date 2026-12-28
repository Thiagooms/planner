import { and, asc, eq, sql } from "drizzle-orm";
import type { Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import type { TodosTable } from "./tables";

export type Todo = { id: string; text: string; dueOn: IsoDate | null; isDone: boolean };

const columnsOf = ({ id, text, dueOn, isDone }: TodosTable) => ({ id, text, dueOn, isDone });
const ownTodo = (table: TodosTable, userId: string, todoId: string) =>
  and(eq(table.userId, userId), eq(table.id, todoId));
const todoNotFound = () => new DomainError("not_found", "Afazer não encontrado.");

export function listTodos(db: Queryable, table: TodosTable, userId: string): Promise<Todo[]> {
  return db
    .select(columnsOf(table))
    .from(table)
    .where(eq(table.userId, userId))
    .orderBy(asc(table.isDone), sql`${table.dueOn} asc nulls last`, asc(table.createdAt), asc(table.id));
}

export async function createTodo(
  db: Queryable,
  table: TodosTable,
  userId: string,
  input: Pick<Todo, "text" | "dueOn">,
): Promise<Todo> {
  const [todo] = await db
    .insert(table)
    .values({ ...input, userId })
    .returning(columnsOf(table));
  return todo;
}

export async function updateTodo(
  db: Queryable,
  table: TodosTable,
  userId: string,
  todoId: string,
  changes: Partial<Omit<Todo, "id">>,
): Promise<Todo> {
  const [todo] = await db.update(table).set(changes).where(ownTodo(table, userId, todoId)).returning(columnsOf(table));
  if (!todo) throw todoNotFound();
  return todo;
}

export async function deleteTodo(db: Queryable, table: TodosTable, userId: string, todoId: string) {
  const deleted = await db.delete(table).where(ownTodo(table, userId, todoId)).returning({ id: table.id });
  if (deleted.length === 0) throw todoNotFound();
}
