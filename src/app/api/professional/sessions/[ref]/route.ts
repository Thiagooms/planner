import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { sessionChangesInput, sessionRefInput } from "@/modules/professional/inputs";
import { updateSession } from "@/modules/professional/sessions";

export const PATCH = apiRoute<{ ref: string }>(async ({ request, params, userId }) =>
  updateSession(db, userId, sessionRefInput.parse(params.ref), await readBody(request, sessionChangesInput)),
);
