import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { recordInput, sessionRefInput } from "@/modules/professional/inputs";
import { deleteRecord, saveRecord } from "@/modules/professional/records";

type Params = { ref: string };

export const PUT = apiRoute<Params>(async ({ request, params, userId }) =>
  saveRecord(db, userId, sessionRefInput.parse(params.ref), await readBody(request, recordInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteRecord(db, userId, sessionRefInput.parse(params.ref)),
);
