"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { Todo } from "@/modules/notebook/todos";
import { FormError, SubmitButton, TextField } from "./form";
import { useSubmit } from "./use-submit";

type TodoValues = Pick<Todo, "text" | "dueOn">;
type TodoFormProps = {
  label?: string;
  dateLabel?: string;
  missingText?: string;
  initial?: TodoValues;
  submitLabel: string;
  onSave: (values: TodoValues) => Promise<void>;
  autoFocus?: boolean;
  children?: ReactNode;
};

const EMPTY: TodoValues = { text: "", dueOn: null };

export function TodoForm({
  label = "Afazer",
  dateLabel = "Prazo (opcional)",
  missingText = "Escreva o afazer.",
  initial = EMPTY,
  submitLabel,
  onSave,
  autoFocus,
  children,
}: TodoFormProps) {
  const { submit, isPending, error } = useSubmit();
  const [text, setText] = useState(initial.text);
  const [dueOn, setDueOn] = useState(initial.dueOn ?? "");
  const [textError, setTextError] = useState<string>();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.querySelector("input");
    if (!text.trim()) {
      setTextError(missingText);
      input?.focus();
      return;
    }
    void submit(async () => {
      await onSave({ text, dueOn: dueOn || null });
      setText(initial.text);
      setDueOn(initial.dueOn ?? "");
      input?.focus();
    });
  }

  return (
    <form className="form" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <TextField
          label={label}
          value={text}
          maxLength={300}
          data-autofocus={autoFocus ? "" : undefined}
          error={text.trim() ? undefined : textError}
          onChange={(event) => {
            setText(event.target.value);
            setTextError(undefined);
          }}
        />
        <TextField
          label={dateLabel}
          type="date"
          min="2000-01-01"
          max="2100-12-31"
          value={dueOn}
          onChange={(event) => setDueOn(event.target.value)}
        />
      </div>
      {error && <FormError>{error}</FormError>}
      <div className="flex flex-wrap gap-2">
        <SubmitButton isPending={isPending}>{submitLabel}</SubmitButton>
        {children}
      </div>
    </form>
  );
}
