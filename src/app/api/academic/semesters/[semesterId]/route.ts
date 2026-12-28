import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { deleteSemester, updateSemester } from "@/modules/academic/semesters";
import { academicIdInput, semesterInput } from "@/modules/academic/inputs";

type Params = { semesterId: string };

export const PUT = apiRoute<Params>(async ({ request, params, userId }) =>
  updateSemester(db, userId, academicIdInput.parse(params.semesterId), await readBody(request, semesterInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteSemester(db, userId, academicIdInput.parse(params.semesterId)),
);
