import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { addNoClassPeriod } from "@/modules/academic/semesters";
import { academicIdInput, noClassPeriodInput } from "@/modules/academic/inputs";

export const POST = apiRoute<{ semesterId: string }>(
  async ({ request, params, userId }) =>
    addNoClassPeriod(db, userId, academicIdInput.parse(params.semesterId), await readBody(request, noClassPeriodInput)),
  201,
);
