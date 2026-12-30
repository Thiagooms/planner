"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { FormError } from "@/components/form";
import { ToggleItem } from "@/components/toggle-item";
import { useSave } from "@/components/use-save";
import { focusViewTitle } from "@/components/view-title";
import { callApi } from "@/lib/api-client";
import type { AcademicTodo } from "@/modules/academic/todos";
import { CourseCode } from "./course-code";
import type { StudyOptions } from "./study-options";
import { TodoDialog } from "./todo-dialog";

type TodoItemProps = {
  todo: AcademicTodo;
  courses: StudyOptions["courses"];
  lead?: ReactNode;
  tag?: ReactNode;
  detail: string;
  isDateOptional?: boolean;
};

export function TodoItem({ todo, courses, lead, tag, detail, isDateOptional }: TodoItemProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const { save, isPending, error } = useSave();
  const { id, course, ...copy } = todo;

  async function toggle(isDone: boolean) {
    await callApi("PATCH", `academic/todos/${id}`, { isDone });
    router.refresh();
  }

  function remove() {
    void save(
      () => callApi("DELETE", `academic/todos/${id}`),
      "Pendência excluída.",
      focusViewTitle,
      () => callApi("POST", "academic/todos", copy),
    );
  }

  return (
    <ToggleItem label={todo.text} detail={detail} checked={todo.isDone} onToggle={toggle} lead={lead}>
      {tag}
      <button
        className="button button-quiet button-compact"
        type="button"
        aria-label={`Editar ${todo.text}`}
        onClick={() => setIsEditing(true)}
      >
        Editar
      </button>
      <button
        className="button button-quiet button-compact"
        type="button"
        aria-label={`Excluir ${todo.text}`}
        aria-disabled={isPending}
        onClick={remove}
      >
        Excluir
      </button>
      {course && <CourseCode course={course} />}
      {error && <FormError>{error}</FormError>}
      {isEditing && (
        <TodoDialog
          courses={courses}
          todo={todo}
          isDateOptional={isDateOptional}
          onClose={() => setIsEditing(false)}
        />
      )}
    </ToggleItem>
  );
}
