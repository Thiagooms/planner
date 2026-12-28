import { apiRoute } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { sessionRefInput } from "@/modules/professional/inputs";
import { restoreSession } from "@/modules/professional/sessions";

export const POST = apiRoute<{ ref: string }>(({ params, userId }) =>
  restoreSession(db, userId, sessionRefInput.parse(params.ref)),
);
