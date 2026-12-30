"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { callApi, errorMessage } from "@/lib/api-client";
import type { Todo } from "@/modules/notebook/todos";
import { Dialog } from "./dialog";
import { DueTag } from "./due-tag";
import { FormError } from "./form";
import type { ModuleName } from "./root-document";
import { useToast } from "./toast";
import { TodoForm } from "./todo-form";
import { ToggleItem } from "./toggle-item";
import { useSubmit } from "./use-submit";
import { focusViewTitle } from "./view-title";

type TodoListProps = { module: ModuleName; todos: Todo[]; today: string };

export function TodoList({ module, todos, today }: TodoListProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<Todo | null>(null);

  async function toggle(id: string, isDone: boolean) {
    await callApi("PATCH", `${module}/todos/${id}`, { isDone });
    router.refresh();
  }

  return (
    <section className="panel grid gap-4" aria-label="Lista de afazeres">
      <TodoForm
        submitLabel="Adicionar"
        onSave={async (values) => {
          await callApi("POST", `${module}/todos`, values);
          router.refresh();
        }}
      />
      {todos.length > 0 ? (
        <ul>
          {todos.map((todo) => (
            <ToggleItem
              key={todo.id}
              label={todo.text}
              checked={todo.isDone}
              onToggle={(isDone) => toggle(todo.id, isDone)}
            >
              {todo.dueOn && <DueTag dueOn={todo.dueOn} isDone={todo.isDone} today={today} />}
              <button
                className="button button-quiet button-compact"
                type="button"
                aria-label={`Editar ${todo.text}`}
                onClick={() => setEditing(todo)}
              >
                Editar
              </button>
            </ToggleItem>
          ))}
        </ul>
      ) : (
        <p className="panel-note">Nenhum afazer na lista.</p>
      )}
      {editing && <TodoDialog module={module} todo={editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

function TodoDialog({ module, todo, onClose }: { module: ModuleName; todo: Todo; onClose: () => void }) {
  const router = useRouter();
  const notify = useToast();
  const { submit, error } = useSubmit();
  const { id, text, dueOn, isDone } = todo;

  async function restore() {
    const restored = await callApi<Todo>("POST", `${module}/todos`, { text, dueOn });
    if (isDone) await callApi("PATCH", `${module}/todos/${restored.id}`, { isDone });
    router.refresh();
  }

  async function remove(close: () => void) {
    await callApi("DELETE", `${module}/todos/${id}`);
    close();
    focusViewTitle();
    router.refresh();
    notify("Afazer excluído.", () => {
      restore().catch((failure) => notify(errorMessage(failure)));
    });
  }

  return (
    <Dialog title="Editar afazer" onClose={onClose}>
      {(close) => (
        <>
          <TodoForm
            initial={todo}
            submitLabel="Salvar"
            autoFocus
            onSave={async (values) => {
              await callApi("PATCH", `${module}/todos/${id}`, values);
              close();
              router.refresh();
              notify("Afazer alterado.");
            }}
          >
            <button className="button button-quiet" type="button" onClick={() => submit(() => remove(close))}>
              Excluir afazer
            </button>
          </TodoForm>
          {error && <FormError>{error}</FormError>}
        </>
      )}
    </Dialog>
  );
}
