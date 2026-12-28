import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { deleteBlock, restoreBlock } from "@/modules/professional/blocks";
import { blockPeriodInput, idInput } from "@/modules/professional/inputs";

type Params = { blockId: string };

export const PUT = apiRoute<Params>(async ({ request, params, userId }) =>
  restoreBlock(db, userId, idInput.parse(params.blockId), await readBody(request, blockPeriodInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) => deleteBlock(db, userId, idInput.parse(params.blockId)));
