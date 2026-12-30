import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { todoInput } from "@/modules/academic/inputs";
import { createTodo } from "@/modules/academic/todos";

export const POST = apiRoute(
  async ({ request, userId }) => createTodo(db, userId, await readBody(request, todoInput)),
  201,
);
