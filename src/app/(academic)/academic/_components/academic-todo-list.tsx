"use client";

import { useRouter } from "next/navigation";
import { DueTag } from "@/components/due-tag";
import { TodoForm } from "@/components/todo-form";
import { callApi } from "@/lib/api-client";
import { describeTodo } from "@/modules/academic/presentation";
import type { AcademicTodo } from "@/modules/academic/todos";
import type { StudyOptions } from "./study-options";
import { TodoItem } from "./todo-item";

type AcademicTodoListProps = { todos: AcademicTodo[]; courses: StudyOptions["courses"]; today: string };

export function AcademicTodoList({ todos, courses, today }: AcademicTodoListProps) {
  const router = useRouter();

  return (
    <section className="panel grid gap-4" aria-label="Lista de pendências">
      <TodoForm
        label="Pendência"
        dateLabel="Dia (opcional)"
        missingText="Escreva a pendência."
        submitLabel="Adicionar"
        onSave={async (values) => {
          await callApi("POST", "academic/todos", values);
          router.refresh();
        }}
      />
      {todos.length > 0 ? (
        <ul>
          {todos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              courses={courses}
              detail={describeTodo(todo, { withStart: true })}
              tag={todo.dueOn && <DueTag dueOn={todo.dueOn} isDone={todo.isDone} today={today} />}
              isDateOptional
            />
          ))}
        </ul>
      ) : (
        <p className="panel-note">Nenhuma pendência na lista.</p>
      )}
    </section>
  );
}
