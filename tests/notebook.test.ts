import { afterAll, beforeEach, describe, expect, inject, it } from "vitest";
import { createDatabase } from "@/db/client";
import * as academic from "@/modules/academic/schema";
import { noteInput, todoChangesInput, todoInput } from "@/modules/notebook/inputs";
import { createNote, deleteNote, listNotes, updateNote } from "@/modules/notebook/notes";
import { createTodo, deleteTodo, listTodos, updateTodo } from "@/modules/notebook/todos";
import * as professional from "@/modules/professional/schema";
import { createTeacher } from "./support/professional";

const db = createDatabase(inject("databaseUrl"));
const modules = [
  { name: "professional", own: professional, other: academic },
  { name: "academic", own: academic, other: professional },
];

let userId: string;
let stranger: string;

beforeEach(async () => {
  userId = await createTeacher(db);
  stranger = await createTeacher(db);
});

afterAll(() => db.$client.end());

describe("afazeres do Profissional", () => {
  it("ordena por prazo, com os concluídos no fim", async () => {
    const texts = [
      ["Sem prazo", null],
      ["Depois", "2026-03-10"],
      ["Antes", "2026-03-03"],
      ["Feito", "2026-03-01"],
    ] as const;
    const created = [];
    for (const [text, dueOn] of texts) created.push(await createTodo(db, professional.todos, userId, { text, dueOn }));
    await updateTodo(db, professional.todos, userId, created[3].id, { isDone: true });
    const list = await listTodos(db, professional.todos, userId);
    expect(list.map(({ text }) => text)).toEqual(["Antes", "Depois", "Sem prazo", "Feito"]);
    await deleteTodo(db, professional.todos, userId, created[0].id);
    expect(await listTodos(db, professional.todos, userId)).toHaveLength(3);
  });

  it("não alcança afazeres de outro usuário", async () => {
    const todo = await createTodo(db, professional.todos, userId, { text: "Meu", dueOn: null });
    const notFound = { code: "not_found" };
    expect(await listTodos(db, professional.todos, stranger)).toEqual([]);
    await expect(updateTodo(db, professional.todos, stranger, todo.id, { isDone: true })).rejects.toMatchObject(notFound);
    await expect(deleteTodo(db, professional.todos, stranger, todo.id)).rejects.toMatchObject(notFound);
  });
});

describe.each(modules)("notas de $name", ({ own, other }) => {
  it("guarda, altera e exclui notas", async () => {
    const first = await createNote(db, own.notes, userId, { title: "Ideias", body: "Linha 1\nLinha 2" });
    await createNote(db, own.notes, userId, { title: "Outra", body: "" });
    await updateNote(db, own.notes, userId, first.id, { title: "Ideias de aula" });
    expect((await listNotes(db, own.notes, userId)).map(({ title }) => title)).toEqual(["Outra", "Ideias de aula"]);
    await deleteNote(db, own.notes, userId, first.id);
    expect(await listNotes(db, own.notes, userId)).toHaveLength(1);
    expect(await listNotes(db, other.notes, userId)).toEqual([]);
  });

  it("não alcança dados de outro usuário nem do outro módulo", async () => {
    const note = await createNote(db, own.notes, userId, { title: "Minha", body: "" });
    const notFound = { code: "not_found" };
    expect(await listNotes(db, own.notes, stranger)).toEqual([]);
    await expect(updateNote(db, own.notes, stranger, note.id, { title: "X" })).rejects.toMatchObject(notFound);
    await expect(deleteNote(db, other.notes, userId, note.id)).rejects.toMatchObject(notFound);
  });
});

describe("entradas", () => {
  it("limpa textos e recusa valores inválidos", () => {
    expect(todoInput.parse({ text: "  Ligar  ", dueOn: "" })).toEqual({ text: "Ligar", dueOn: null });
    expect(noteInput.parse({ title: " A " })).toEqual({ title: "A", body: "" });
    expect(todoInput.safeParse({ text: " " }).success).toBe(false);
    expect(todoInput.safeParse({ text: "A", dueOn: "2026-02-30" }).success).toBe(false);
    expect(todoChangesInput.safeParse({}).success).toBe(false);
  });
});
