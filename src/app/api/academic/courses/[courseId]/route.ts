import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { deleteCourse, updateCourse } from "@/modules/academic/courses";
import { academicIdInput, courseInput } from "@/modules/academic/inputs";

type Params = { courseId: string };

export const PUT = apiRoute<Params>(async ({ request, params, userId }) =>
  updateCourse(db, userId, academicIdInput.parse(params.courseId), await readBody(request, courseInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteCourse(db, userId, academicIdInput.parse(params.courseId)),
);
