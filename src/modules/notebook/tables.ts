import { boolean, date, index, text, timestamp, uuid, type PgSchema } from "drizzle-orm/pg-core";
import { users } from "@/modules/identity/schema";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const userId = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const defineTodos = (schema: PgSchema) =>
  schema.table(
    "todos",
    {
      id: id(),
      userId: userId(),
      text: text("text").notNull(),
      dueOn: date("due_on", { mode: "string" }),
      isDone: boolean("is_done").notNull().default(false),
      createdAt: createdAt(),
    },
    (table) => [index("todos_user_idx").on(table.userId)],
  );

export const defineNotes = (schema: PgSchema) =>
  schema.table(
    "notes",
    {
      id: id(),
      userId: userId(),
      title: text("title").notNull(),
      body: text("body").notNull().default(""),
      createdAt: createdAt(),
    },
    (table) => [index("notes_user_idx").on(table.userId)],
  );

export type TodosTable = ReturnType<typeof defineTodos>;
export type NotesTable = ReturnType<typeof defineNotes>;
