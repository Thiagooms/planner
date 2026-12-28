"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Icon } from "./icon";

type FieldProps = { label: string; hint?: string; error?: string; "data-autofocus"?: boolean | string };

export function FormError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p className="field-error" id={id} role="alert">
      <Icon name="warning" />
      {children}
    </p>
  );
}

function FieldFrame({ id, label, hint, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && <FormError id={`${id}-error`}>{error}</FormError>}
    </div>
  );
}

const describe = (id: string, { hint, error }: Omit<FieldProps, "label">) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
});

export function TextField({ label, hint, error, ...input }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <input className="field-control" id={id} autoComplete="off" {...input} {...describe(id, { hint, error })} />
    </FieldFrame>
  );
}

export function TextAreaField({
  label,
  hint,
  error,
  ...input
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <textarea className="field-control" id={id} rows={3} {...input} {...describe(id, { hint, error })} />
    </FieldFrame>
  );
}

type SelectFieldProps = {
  label: string;
  groupLabel: string;
  options: { value: number; label: string }[];
  value: number;
  onChange: (value: number) => void;
};

export function SelectField({ label, groupLabel, options, value, onChange }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <label className="field-label" htmlFor={id}>
        <span className="sr-only">{groupLabel}, </span>
        {label}
      </label>
      <select
        className="field-control"
        id={id}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

type SelectInputProps = {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
};

export function SelectInput({ label, options, value, onChange }: SelectInputProps) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label}>
      <select className="field-control" id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldFrame>
  );
}

type Choice<Value> = { value: Value; label: string; disabled?: boolean };
type ChoiceGroupProps<Value> = {
  legend: string;
  options: Choice<Value>[];
  value: Value | null;
  onChange: (value: Value) => void;
  even?: boolean;
};

export function ChoiceGroup<Value extends string | number>({
  legend,
  options,
  value,
  onChange,
  even = false,
}: ChoiceGroupProps<Value>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="field-label">{legend}</legend>
      <div className={even ? "choices choices-even" : "choices"}>
        {options.map((option) => (
          <label className="choice" key={option.value}>
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type CheckFieldProps = { label: string; checked: boolean; onChange: (checked: boolean) => void };

export function CheckField({ label, checked, onChange }: CheckFieldProps) {
  return (
    <label className="check">
      <input
        className="checkbox"
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

type SubmitButtonProps = { isPending: boolean; children: ReactNode; pendingLabel?: string; tone?: "primary" | "danger" };

export function SubmitButton({
  isPending,
  children,
  pendingLabel = "Salvando",
  tone = "primary",
}: SubmitButtonProps) {
  return (
    <button className={`button button-${tone}`} type="submit" aria-busy={isPending} aria-disabled={isPending}>
      {isPending && <span className="spinner" aria-hidden="true" />}
      {isPending ? pendingLabel : children}
    </button>
  );
}
