import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { deleteAssessment, updateAssessment } from "@/modules/academic/assessments";
import { academicIdInput, assessmentChangesInput } from "@/modules/academic/inputs";

type Params = { assessmentId: string };

export const PATCH = apiRoute<Params>(async ({ request, params, userId }) =>
  updateAssessment(db, userId, academicIdInput.parse(params.assessmentId), await readBody(request, assessmentChangesInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteAssessment(db, userId, academicIdInput.parse(params.assessmentId)),
);
