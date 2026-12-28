import { apiRoute } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { deleteBlock } from "@/modules/professional/blocks";
import { idInput } from "@/modules/professional/inputs";

export const DELETE = apiRoute<{ blockId: string }>(({ params, userId }) =>
  deleteBlock(db, userId, idInput.parse(params.blockId)),
);
