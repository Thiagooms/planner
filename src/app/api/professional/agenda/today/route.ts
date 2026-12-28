import { apiRoute } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { todayInSaoPaulo } from "@/lib/calendar";
import { getDay } from "@/modules/professional/agenda";

export const GET = apiRoute(({ userId }) => getDay(db, userId, todayInSaoPaulo()));
