import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { idInput, topicChangesInput, topicRestoreInput } from "@/modules/professional/inputs";
import { deleteTopic, restoreTopic, updateTopic } from "@/modules/professional/plans";

type Params = { topicId: string };

export const PATCH = apiRoute<Params>(async ({ request, params, userId }) =>
  updateTopic(db, userId, idInput.parse(params.topicId), await readBody(request, topicChangesInput)),
);

export const PUT = apiRoute<Params>(async ({ request, params, userId }) =>
  restoreTopic(db, userId, idInput.parse(params.topicId), await readBody(request, topicRestoreInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) => deleteTopic(db, userId, idInput.parse(params.topicId)));
