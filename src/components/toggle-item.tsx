"use client";

import { startTransition, useEffect, useOptimistic, useRef, useState, type ReactNode } from "react";
import { errorMessage } from "@/lib/api-client";
import { FormError } from "./form";

type ToggleItemProps = {
  id?: string;
  label: string;
  checked: boolean;
  onToggle: (checked: boolean) => Promise<void>;
  lead?: ReactNode;
  detail?: string;
  children?: ReactNode;
};

export function ToggleItem({ id, label, checked, onToggle, lead, detail, children }: ToggleItemProps) {
  const [isChecked, setIsChecked] = useOptimistic(checked);
  const [error, setError] = useState<string | null>(null);
  const checkbox = useRef<HTMLInputElement>(null);
  const wasToggled = useRef(false);

  useEffect(() => {
    if (wasToggled.current && document.activeElement === document.body) checkbox.current?.focus();
    wasToggled.current = false;
  }, [checked]);

  function toggle(next: boolean) {
    wasToggled.current = true;
    startTransition(async () => {
      setIsChecked(next);
      try {
        await onToggle(next);
        setError(null);
      } catch (failure) {
        setError(errorMessage(failure));
      }
    });
  }

  return (
    <li className="todo-item" id={id}>
      {lead}
      <label className="check">
        <input
          className="checkbox"
          type="checkbox"
          ref={checkbox}
          checked={isChecked}
          onChange={(event) => toggle(event.target.checked)}
        />
        <span className="wrap-anywhere">
          {label}
          {detail && <small className="stat-note block">{detail}</small>}
        </span>
      </label>
      {children && <div className="todo-end">{children}</div>}
      {error && <FormError>{error}</FormError>}
    </li>
  );
}
