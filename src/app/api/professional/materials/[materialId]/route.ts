import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { idInput, materialChangesInput } from "@/modules/professional/inputs";
import { deleteMaterial, updateMaterial } from "@/modules/professional/materials";

type Params = { materialId: string };

export const PATCH = apiRoute<Params>(async ({ request, params, userId }) =>
  updateMaterial(db, userId, idInput.parse(params.materialId), await readBody(request, materialChangesInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteMaterial(db, userId, idInput.parse(params.materialId)),
);
