import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { materialInput, sessionRefInput } from "@/modules/professional/inputs";
import { addMaterial } from "@/modules/professional/materials";

export const POST = apiRoute<{ ref: string }>(
  async ({ request, params, userId }) =>
    addMaterial(db, userId, sessionRefInput.parse(params.ref), await readBody(request, materialInput)),
  201,
);
