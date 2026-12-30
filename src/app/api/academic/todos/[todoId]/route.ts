import { apiRoute, readBody } from "@/app/api/_lib/api-route";
import { db } from "@/db";
import { academicIdInput, todoChangesInput } from "@/modules/academic/inputs";
import { deleteTodo, updateTodo } from "@/modules/academic/todos";

type Params = { todoId: string };

export const PATCH = apiRoute<Params>(async ({ request, params, userId }) =>
  updateTodo(db, userId, academicIdInput.parse(params.todoId), await readBody(request, todoChangesInput)),
);

export const DELETE = apiRoute<Params>(({ params, userId }) =>
  deleteTodo(db, userId, academicIdInput.parse(params.todoId)),
);
