import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { todos } from "@/modules/professional/schema";
import { entryIdInput, todoChangesInput } from "@/modules/notebook/inputs";
import { deleteTodo, updateTodo } from "@/modules/notebook/todos";

type Params = { todoId: string };

export const PATCH = apiRoute<Params>(async ({ request, params, userId }) =>
  updateTodo(db, todos, userId, entryIdInput.parse(params.todoId), await readBody(request, todoChangesInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteTodo(db, todos, userId, entryIdInput.parse(params.todoId)),
);
