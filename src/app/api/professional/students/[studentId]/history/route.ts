import { apiRoute } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { getStudentHistory } from "@/modules/professional/history";
import { idInput } from "@/modules/professional/inputs";

export const GET = apiRoute<{ studentId: string }>(({ params, userId }) =>
  getStudentHistory(db, userId, idInput.parse(params.studentId)),
);
