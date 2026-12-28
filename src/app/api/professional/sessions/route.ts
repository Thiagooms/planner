import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { sessionInput } from "@/modules/professional/inputs";
import { createSession } from "@/modules/professional/sessions";

export const POST = apiRoute(
  async ({ request, userId }) => createSession(db, userId, await readBody(request, sessionInput)),
  201,
);
