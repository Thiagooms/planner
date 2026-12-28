import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { seriesInput } from "@/modules/professional/inputs";
import { createSeries } from "@/modules/professional/series";

export const POST = apiRoute(
  async ({ request, userId }) => createSeries(db, userId, await readBody(request, seriesInput)),
  201,
);
