import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { notes } from "@/modules/professional/schema";
import { entryIdInput, noteChangesInput } from "@/modules/notebook/inputs";
import { deleteNote, updateNote } from "@/modules/notebook/notes";

type Params = { noteId: string };

export const PATCH = apiRoute<Params>(async ({ request, params, userId }) =>
  updateNote(db, notes, userId, entryIdInput.parse(params.noteId), await readBody(request, noteChangesInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteNote(db, notes, userId, entryIdInput.parse(params.noteId)),
);
