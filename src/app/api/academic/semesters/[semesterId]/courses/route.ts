import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { createCourse } from "@/modules/academic/courses";
import { academicIdInput, courseInput } from "@/modules/academic/inputs";

export const POST = apiRoute<{ semesterId: string }>(
  async ({ request, params, userId }) =>
    createCourse(db, userId, academicIdInput.parse(params.semesterId), await readBody(request, courseInput)),
  201,
);
