import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { gradedActivityChangesInput, idInput } from "@/modules/professional/inputs";
import { updateGradedActivity } from "@/modules/professional/records";

export const PATCH = apiRoute<{ activityId: string }>(async ({ request, params, userId }) =>
  updateGradedActivity(
    db,
    userId,
    idInput.parse(params.activityId),
    await readBody(request, gradedActivityChangesInput),
  ),
);
