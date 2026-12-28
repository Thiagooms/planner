"use client";

import { useState, type FormEvent } from "react";
import { FormError, SubmitButton, TextField } from "@/components/form";
import { useSave } from "@/components/use-save";
import { callApi } from "@/lib/api-client";
import { formatDayTitle, formatPeriod } from "@/lib/date-format";
import type { NoClassPeriod, Semester } from "@/modules/academic/semesters";

type NoClassPanelProps = { semester: Semester; periods: NoClassPeriod[] };

const describe = ({ startsOn, endsOn }: NoClassPeriod) =>
  startsOn === endsOn ? formatDayTitle(startsOn) : formatPeriod(startsOn, endsOn);

export function NoClassPanel({ semester, periods }: NoClassPanelProps) {
  const { save, isPending, error } = useSave();
  const [errors, setErrors] = useState<{ startsOn?: string; endsOn?: string }>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const [startsOn, lastDay, reason] = ["startsOn", "endsOn", "reason"].map((field) => String(data.get(field)));
    const endsOn = lastDay || startsOn;
    const found = {
      startsOn: startsOn ? undefined : "Escolha o dia.",
      endsOn: endsOn < startsOn ? "O fim não pode ser antes do início." : undefined,
    };
    setErrors(found);
    const invalid = found.startsOn ? "startsOn" : found.endsOn ? "endsOn" : null;
    if (invalid) {
      form.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    const input = { startsOn, endsOn, reason };
    void save(
      () => callApi("POST", `academic/semesters/${semester.id}/no-class-periods`, input),
      "Dias sem aula adicionados.",
      () => {
        form.reset();
        form.querySelector("input")?.focus();
      },
    );
  }

  const remove = ({ id, startsOn, endsOn, reason }: NoClassPeriod) =>
    save(
      () => callApi("DELETE", `academic/no-class-periods/${id}`),
      "Dias sem aula removidos.",
      () => document.getElementById("no-class-title")?.focus(),
      () => callApi("POST", `academic/semesters/${semester.id}/no-class-periods`, { startsOn, endsOn, reason }),
    );

  return (
    <section className="panel grid gap-4" aria-labelledby="no-class-title">
      <h2 className="display panel-title" id="no-class-title" tabIndex={-1}>
        Dias sem aula
      </h2>
      {periods.length > 0 ? (
        <ul className="rows">
          {periods.map((period) => (
            <li className="row" key={period.id}>
              <div className="row-main wrap-anywhere">
                {describe(period)}
                {period.reason && <small>{period.reason}</small>}
              </div>
              <button
                className="button button-quiet button-compact"
                type="button"
                aria-label={`Remover ${describe(period)}`}
                onClick={() => remove(period)}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="panel-note">Nenhum feriado ou recesso. As aulas aparecem em todas as semanas do semestre.</p>
      )}
      <form className="form" noValidate onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Dia"
            name="startsOn"
            type="date"
            min={semester.startsOn}
            max={semester.endsOn}
            error={errors.startsOn}
          />
          <TextField
            label="Até (opcional)"
            name="endsOn"
            type="date"
            min={semester.startsOn}
            max={semester.endsOn}
            error={errors.endsOn}
          />
        </div>
        <TextField label="Motivo (opcional)" name="reason" maxLength={120} />
        {error && <FormError>{error}</FormError>}
        <div>
          <SubmitButton isPending={isPending}>Adicionar dias sem aula</SubmitButton>
        </div>
      </form>
    </section>
  );
}
