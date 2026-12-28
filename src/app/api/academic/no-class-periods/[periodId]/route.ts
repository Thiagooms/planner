import { apiRoute } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { academicIdInput } from "@/modules/academic/inputs";
import { deleteNoClassPeriod } from "@/modules/academic/semesters";

export const DELETE = apiRoute<{ periodId: string }>(({ params, userId }) =>
  deleteNoClassPeriod(db, userId, academicIdInput.parse(params.periodId)),
);
