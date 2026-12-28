import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { getAvailability, replaceAvailability } from "@/modules/professional/availability";
import { availabilityInput } from "@/modules/professional/inputs";

export const GET = apiRoute(({ userId }) => getAvailability(db, userId));

export const PUT = apiRoute(async ({ request, userId }) =>
  replaceAvailability(db, userId, await readBody(request, availabilityInput)),
);
