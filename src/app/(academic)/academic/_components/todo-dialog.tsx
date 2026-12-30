"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "@/components/dialog";
import { FormError, SelectInput, SubmitButton, TextAreaField, TextField } from "@/components/form";
import { useSave } from "@/components/use-save";
import { callApi } from "@/lib/api-client";
import { parseTimeValue, toTimeValue } from "@/lib/date-format";
import type { AcademicTodo } from "@/modules/academic/todos";
import { includeSaved, type StudyOptions } from "./study-options";

type Courses = StudyOptions["courses"];
type TodoDialogProps = {
  courses: Courses;
  todo?: AcademicTodo;
  date?: string;
  isDateOptional?: boolean;
  onClose: () => void;
};
type NewTodoButtonProps = {
  courses: Courses;
  date: string;
  className?: string;
  label?: string;
  children?: ReactNode;
};

const NO_COURSE = "";
const FIELDS = ["text", "date", "start", "end"] as const;

export function NewTodoButton({
  courses,
  date,
  className = "button button-secondary button-compact",
  label,
  children = "Nova pendência",
}: NewTodoButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button className={className} type="button" aria-label={label} title={label} onClick={() => setIsOpen(true)}>
        {children}
      </button>
      {isOpen && <TodoDialog courses={courses} date={date} onClose={() => setIsOpen(false)} />}
    </>
  );
}

export function TodoDialog({ courses, todo, date, isDateOptional = false, onClose }: TodoDialogProps) {
  const { save, isPending, error } = useSave();
  const [courseId, setCourseId] = useState(todo?.courseId ?? NO_COURSE);
  const [errors, setErrors] = useState<Partial<Record<(typeof FIELDS)[number], string>>>({});
  const savedCourse = todo?.courseId && todo.course ? { id: todo.courseId, name: todo.course.name } : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const [text, dueOn, start, end, details] = [...FIELDS, "details"].map((name) => String(data.get(name)).trim());
    const [startMinute, endMinute] = [parseTimeValue(start), parseTimeValue(end)];
    const isEndEarly = startMinute !== null && endMinute !== null && endMinute <= startMinute;
    const isDateNeeded = !isDateOptional || startMinute !== null || endMinute !== null;
    const found = {
      text: text ? undefined : "Escreva o que precisa fazer.",
      date: !dueOn && isDateNeeded ? "Escolha o dia." : undefined,
      start: endMinute !== null && startMinute === null ? "Informe a hora de início." : undefined,
      end: isEndEarly ? "Use uma hora depois do início." : undefined,
    };
    setErrors(found);
    const invalid = FIELDS.find((name) => found[name]);
    if (invalid) {
      form.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    const input = { text, courseId: courseId || null, dueOn: dueOn || null, startMinute, endMinute, details };
    void save(
      () => (todo ? callApi("PATCH", `academic/todos/${todo.id}`, input) : callApi("POST", "academic/todos", input)),
      todo ? "Pendência alterada." : "Pendência adicionada.",
      close,
    );
  }

  return (
    <Dialog title={todo ? "Editar pendência" : "Nova pendência"} onClose={onClose}>
      {(close) => (
        <form className="form" noValidate onSubmit={(event) => handleSubmit(event, close)}>
          <TextField
            label="O que fazer"
            name="text"
            placeholder="Ex.: Fazer seminário"
            maxLength={300}
            defaultValue={todo?.text}
            data-autofocus
            error={errors.text}
          />
          <SelectInput
            label="Disciplina"
            options={[
              { value: NO_COURSE, label: "Geral / Sem disciplina" },
              ...includeSaved(courses, savedCourse).map(({ id, name }) => ({ value: id, label: name })),
            ]}
            value={courseId}
            onChange={setCourseId}
          />
          <TextField
            label={isDateOptional ? "Dia (opcional)" : "Dia"}
            name="date"
            type="date"
            min="2000-01-01"
            max="2100-12-31"
            defaultValue={todo?.dueOn ?? date}
            error={errors.date}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Das (opcional)"
              name="start"
              type="time"
              defaultValue={todo && todo.startMinute !== null ? toTimeValue(todo.startMinute) : undefined}
              error={errors.start}
            />
            <TextField
              label="Até (opcional)"
              name="end"
              type="time"
              defaultValue={todo && todo.endMinute !== null ? toTimeValue(todo.endMinute) : undefined}
              error={errors.end}
            />
          </div>
          <TextAreaField
            label="Observações (opcional)"
            name="details"
            maxLength={500}
            defaultValue={todo?.details ?? undefined}
          />
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending}>Salvar pendência</SubmitButton>
          </div>
        </form>
      )}
    </Dialog>
  );
}
