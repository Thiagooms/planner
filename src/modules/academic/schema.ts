import { pgSchema } from "drizzle-orm/pg-core";
import { defineNotes, defineTodos } from "@/modules/notebook/tables";

export const academicSchema = pgSchema("academic");

export const todos = defineTodos(academicSchema);
export const notes = defineNotes(academicSchema);
