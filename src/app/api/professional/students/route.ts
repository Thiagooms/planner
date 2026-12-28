import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { studentInput } from "@/modules/professional/inputs";
import { createStudent, listStudents } from "@/modules/professional/students";

export const GET = apiRoute(({ userId }) => listStudents(db, userId));

export const POST = apiRoute(
  async ({ request, userId }) => createStudent(db, userId, await readBody(request, studentInput)),
  201,
);
