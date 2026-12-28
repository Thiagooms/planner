import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { todayInSaoPaulo } from "@/lib/calendar";
import { addAbsence } from "@/modules/academic/absences";
import { absenceInput, academicIdInput } from "@/modules/academic/inputs";

export const POST = apiRoute<{ courseId: string }>(
  async ({ request, params, userId }) =>
    addAbsence(
      db,
      userId,
      academicIdInput.parse(params.courseId),
      await readBody(request, absenceInput),
      todayInSaoPaulo(),
    ),
  201,
);
