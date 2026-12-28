import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { studyBlockInput } from "@/modules/academic/inputs";
import { createStudyBlock } from "@/modules/academic/study-blocks";

export const POST = apiRoute(
  async ({ request, userId }) => createStudyBlock(db, userId, await readBody(request, studyBlockInput)),
  201,
);
