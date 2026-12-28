import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { academicIdInput, studyBlockChangesInput } from "@/modules/academic/inputs";
import { deleteStudyBlock, updateStudyBlock } from "@/modules/academic/study-blocks";

type Params = { studyBlockId: string };

export const PATCH = apiRoute<Params>(async ({ request, params, userId }) =>
  updateStudyBlock(db, userId, academicIdInput.parse(params.studyBlockId), await readBody(request, studyBlockChangesInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteStudyBlock(db, userId, academicIdInput.parse(params.studyBlockId)),
);
