import { apiRoute } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { todayInSaoPaulo } from "@/lib/calendar";
import { getWeek } from "@/modules/professional/agenda";
import { dateInput } from "@/modules/professional/inputs";

export const GET = apiRoute(({ request, userId }) => {
  const date = new URL(request.url).searchParams.get("date") ?? todayInSaoPaulo();
  return getWeek(db, userId, dateInput.parse(date));
});
