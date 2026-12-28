import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { createSemester } from "@/modules/academic/semesters";
import { semesterInput } from "@/modules/academic/inputs";

export const POST = apiRoute(
  async ({ request, userId }) => createSemester(db, userId, await readBody(request, semesterInput)),
  201,
);
