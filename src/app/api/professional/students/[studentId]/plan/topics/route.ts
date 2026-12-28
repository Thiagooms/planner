import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { idInput, topicsInput } from "@/modules/professional/inputs";
import { addTopics } from "@/modules/professional/plans";

export const POST = apiRoute<{ studentId: string }>(async ({ request, params, userId }) => {
  const { titles } = await readBody(request, topicsInput);
  return addTopics(db, userId, idInput.parse(params.studentId), titles);
}, 201);
