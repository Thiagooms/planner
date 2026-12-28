import { and, desc, eq } from "drizzle-orm";
import type { Queryable } from "@/db/client";
import { DomainError } from "@/lib/domain-error";
import type { NotesTable } from "./tables";

export type Note = { id: string; title: string; body: string };
export type NoteInput = Omit<Note, "id">;

const columnsOf = ({ id, title, body }: NotesTable) => ({ id, title, body });
const ownNote = (table: NotesTable, userId: string, noteId: string) =>
  and(eq(table.userId, userId), eq(table.id, noteId));
const noteNotFound = () => new DomainError("not_found", "Nota não encontrada.");

export function listNotes(db: Queryable, table: NotesTable, userId: string): Promise<Note[]> {
  return db
    .select(columnsOf(table))
    .from(table)
    .where(eq(table.userId, userId))
    .orderBy(desc(table.createdAt), desc(table.id));
}

export async function createNote(db: Queryable, table: NotesTable, userId: string, input: NoteInput): Promise<Note> {
  const [note] = await db
    .insert(table)
    .values({ ...input, userId })
    .returning(columnsOf(table));
  return note;
}

export async function updateNote(
  db: Queryable,
  table: NotesTable,
  userId: string,
  noteId: string,
  changes: Partial<NoteInput>,
): Promise<Note> {
  const [note] = await db.update(table).set(changes).where(ownNote(table, userId, noteId)).returning(columnsOf(table));
  if (!note) throw noteNotFound();
  return note;
}

export async function deleteNote(db: Queryable, table: NotesTable, userId: string, noteId: string) {
  const deleted = await db.delete(table).where(ownNote(table, userId, noteId)).returning({ id: table.id });
  if (deleted.length === 0) throw noteNotFound();
}
