import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { idInput, topicChangesInput } from "@/modules/professional/inputs";
import { deleteTopic, updateTopic } from "@/modules/professional/plans";

type Params = { topicId: string };

export const PATCH = apiRoute<Params>(async ({ request, params, userId }) =>
  updateTopic(db, userId, idInput.parse(params.topicId), await readBody(request, topicChangesInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) => deleteTopic(db, userId, idInput.parse(params.topicId)));
