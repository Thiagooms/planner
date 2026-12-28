import { apiRoute } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { idInput } from "@/modules/professional/inputs";
import { getStudentPlan } from "@/modules/professional/plans";

export const GET = apiRoute<{ studentId: string }>(({ params, userId }) =>
  getStudentPlan(db, userId, idInput.parse(params.studentId)),
);
