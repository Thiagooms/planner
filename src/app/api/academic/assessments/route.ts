import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { createAssessment } from "@/modules/academic/assessments";
import { assessmentInput } from "@/modules/academic/inputs";

export const POST = apiRoute(
  async ({ request, userId }) => createAssessment(db, userId, await readBody(request, assessmentInput)),
  201,
);
