import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { idInput, studentChangesInput } from "@/modules/professional/inputs";
import { deleteStudent, updateStudent } from "@/modules/professional/students";

type Params = { studentId: string };

export const PATCH = apiRoute<Params>(async ({ request, params, userId }) =>
  updateStudent(db, userId, idInput.parse(params.studentId), await readBody(request, studentChangesInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteStudent(db, userId, idInput.parse(params.studentId)),
);
