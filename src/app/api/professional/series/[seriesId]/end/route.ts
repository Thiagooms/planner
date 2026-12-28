import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { idInput, seriesEndInput } from "@/modules/professional/inputs";
import { endSeries } from "@/modules/professional/series";

export const POST = apiRoute<{ seriesId: string }>(async ({ request, params, userId }) => {
  const { fromDate } = await readBody(request, seriesEndInput);
  return endSeries(db, userId, idInput.parse(params.seriesId), fromDate);
});
