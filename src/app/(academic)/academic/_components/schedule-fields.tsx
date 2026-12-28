"use client";

import { useRef } from "react";
import { FormError, SelectInput, TextField } from "@/components/form";
import { toTimeValue, WEEKDAYS } from "@/lib/date-format";
import type { ClassTime } from "@/modules/academic/courses";

export type ScheduleDraft = { key: number; weekday: string; start: string; end: string };

export const toScheduleDraft = ({ weekday, startMinute, endMinute }: ClassTime, key: number): ScheduleDraft => ({
  key,
  weekday: String(weekday),
  start: toTimeValue(startMinute),
  end: toTimeValue(endMinute),
});

const MAX_SCHEDULES = 14;
const WEEKDAY_OPTIONS = WEEKDAYS.map(({ weekday, label }) => ({ value: String(weekday), label }));

type ScheduleFieldsProps = {
  drafts: ScheduleDraft[];
  onChange: (drafts: ScheduleDraft[]) => void;
  problem?: { key?: number; message: string };
};

export function ScheduleFields({ drafts, onChange, problem }: ScheduleFieldsProps) {
  const nextKey = useRef(drafts.length);
  const fieldset = useRef<HTMLFieldSetElement>(null);
  const update = (key: number, changes: Partial<ScheduleDraft>) =>
    onChange(drafts.map((draft) => (draft.key === key ? { ...draft, ...changes } : draft)));

  function add() {
    const last = drafts.at(-1);
    onChange([
      ...drafts,
      { key: nextKey.current++, weekday: last?.weekday ?? "1", start: last?.start ?? "", end: last?.end ?? "" },
    ]);
  }

  function remove(key: number) {
    onChange(drafts.filter((draft) => draft.key !== key));
    fieldset.current?.querySelector<HTMLButtonElement>("[data-add]")?.focus();
  }

  return (
    <fieldset className="grid gap-3" ref={fieldset}>
      <legend className="field-label">Horários da semana</legend>
      {drafts.map(({ key, weekday, start, end }, index) => (
        <div className="grid gap-2 border-t border-(--color-line) pt-3" key={key} role="group" aria-label={`Horário ${index + 1}`}>
          <SelectInput
            label="Dia"
            options={WEEKDAY_OPTIONS}
            value={weekday}
            onChange={(value) => update(key, { weekday: value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Início"
              type="time"
              name={`start-${key}`}
              value={start}
              onChange={(event) => update(key, { start: event.target.value })}
            />
            <TextField
              label="Fim"
              type="time"
              value={end}
              onChange={(event) => update(key, { end: event.target.value })}
            />
          </div>
          {problem?.key === key && <FormError>{problem.message}</FormError>}
          <button
            className="button button-quiet button-compact justify-self-start"
            type="button"
            onClick={() => remove(key)}
          >
            Remover horário {index + 1}
          </button>
        </div>
      ))}
      {drafts.length < MAX_SCHEDULES && (
        <button
          className="button button-secondary button-compact justify-self-start"
          type="button"
          data-add=""
          onClick={add}
        >
          Adicionar horário
        </button>
      )}
    </fieldset>
  );
}
