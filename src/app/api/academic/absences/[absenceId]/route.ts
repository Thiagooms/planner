import { apiRoute } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { deleteAbsence } from "@/modules/academic/absences";
import { academicIdInput } from "@/modules/academic/inputs";

export const DELETE = apiRoute<{ absenceId: string }>(({ params, userId }) =>
  deleteAbsence(db, userId, academicIdInput.parse(params.absenceId)),
);
