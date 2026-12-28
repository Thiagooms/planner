import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { idInput, pushInput, sessionRefInput } from "@/modules/professional/inputs";
import { pushTopic, undoPush } from "@/modules/professional/plans";

type Params = { studentId: string; ref: string };

export const PUT = apiRoute<Params>(async ({ request, params, userId }) => {
  const { confirmedRefs } = await readBody(request, pushInput);
  return pushTopic(db, userId, idInput.parse(params.studentId), sessionRefInput.parse(params.ref), confirmedRefs);
});

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  undoPush(db, userId, idInput.parse(params.studentId), sessionRefInput.parse(params.ref)),
);
