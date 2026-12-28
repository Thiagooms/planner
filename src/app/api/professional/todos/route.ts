import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { todos } from "@/modules/professional/schema";
import { todoInput } from "@/modules/notebook/inputs";
import { createTodo } from "@/modules/notebook/todos";

export const POST = apiRoute(
  async ({ request, userId }) => createTodo(db, todos, userId, await readBody(request, todoInput)),
  201,
);
