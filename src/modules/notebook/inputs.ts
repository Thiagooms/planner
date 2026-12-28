import { z } from "zod";
import { isStorableDate } from "@/lib/calendar";

const hasChanges = (changes: object) => Object.keys(changes).length > 0;
const NO_CHANGES = "Informe pelo menos uma alteração.";

const todoText = z.string().trim().min(1).max(300);
const dueOn = z
  .string()
  .refine((value) => !value || isStorableDate(value), "Data inválida.")
  .transform((value) => value || null)
  .nullable();
const noteTitle = z.string().trim().min(1).max(120);
const noteBody = z.string().trim().max(20_000);

export const entryIdInput = z.uuid();

export const todoInput = z.strictObject({ text: todoText, dueOn: dueOn.default(null) });
export const todoChangesInput = z
  .strictObject({ text: todoText, dueOn, isDone: z.boolean() })
  .partial()
  .refine(hasChanges, NO_CHANGES);

export const noteInput = z.strictObject({ title: noteTitle, body: noteBody.default("") });
export const noteChangesInput = z
  .strictObject({ title: noteTitle, body: noteBody })
  .partial()
  .refine(hasChanges, NO_CHANGES);
