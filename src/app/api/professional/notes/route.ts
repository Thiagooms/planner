import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { notes } from "@/modules/professional/schema";
import { noteInput } from "@/modules/notebook/inputs";
import { createNote } from "@/modules/notebook/notes";

export const POST = apiRoute(
  async ({ request, userId }) => createNote(db, notes, userId, await readBody(request, noteInput)),
  201,
);
