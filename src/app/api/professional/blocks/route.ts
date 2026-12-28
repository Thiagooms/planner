import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { todayInSaoPaulo } from "@/lib/calendar";
import { createBlock, listBlocks } from "@/modules/professional/blocks";
import { blockInput, dateInput } from "@/modules/professional/inputs";

export const GET = apiRoute(({ request, userId }) => {
  const from = new URL(request.url).searchParams.get("from") ?? todayInSaoPaulo();
  return listBlocks(db, userId, dateInput.parse(from));
});

export const POST = apiRoute(
  async ({ request, userId }) => createBlock(db, userId, await readBody(request, blockInput)),
  201,
);
