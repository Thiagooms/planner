"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckField, FormError, SelectField, SubmitButton } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { callApi } from "@/lib/api-client";
import type { AvailabilityWindow } from "@/modules/professional/availability";

type DayDraft = AvailabilityWindow & { isOpen: boolean };

const WEEKDAYS = [
  { weekday: 1, label: "Segunda" },
  { weekday: 2, label: "Terça" },
  { weekday: 3, label: "Quarta" },
  { weekday: 4, label: "Quinta" },
  { weekday: 5, label: "Sexta" },
  { weekday: 6, label: "Sábado" },
  { weekday: 0, label: "Domingo" },
];

const hourOptions = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, offset) => ({ value: from + offset, label: `${from + offset}h` }));

const toDrafts = (windows: AvailabilityWindow[]): DayDraft[] =>
  WEEKDAYS.map(({ weekday }) => {
    const window = windows.find((candidate) => candidate.weekday === weekday);
    const { startHour, endHour } = window ?? windows[0];
    return { weekday, startHour, endHour, isOpen: window !== undefined };
  });

export function AvailabilityForm({ windows }: { windows: AvailabilityWindow[] }) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const [days, setDays] = useState(() => toDrafts(windows));
  const [hasTriedEmpty, setHasTriedEmpty] = useState(false);
  const openDays = days.filter(({ isOpen }) => isOpen);

  const update = (weekday: number, changes: Partial<DayDraft>) =>
    setDays(days.map((day) => (day.weekday === weekday ? { ...day, ...changes } : day)));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (openDays.length === 0) {
      setHasTriedEmpty(true);
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    void submit(async () => {
      const body = openDays.map(({ weekday, startHour, endHour }) => ({ weekday, startHour, endHour }));
      await callApi("PUT", "professional/availability", body);
      router.refresh();
      notify("Janela de atendimento salva.");
    });
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <ul className="rows">
        {WEEKDAYS.map(({ weekday, label }) => {
          const day = days.find((candidate) => candidate.weekday === weekday)!;
          return (
            <li className="row flex-wrap" key={weekday}>
              <div className="min-w-32 flex-1">
                <CheckField label={label} checked={day.isOpen} onChange={(isOpen) => update(weekday, { isOpen })} />
              </div>
              {day.isOpen ? (
                <div className="flex flex-wrap gap-4">
                  <SelectField
                    groupLabel={label}
                    label="Das"
                    options={hourOptions(0, 23)}
                    value={day.startHour}
                    onChange={(startHour) =>
                      update(weekday, { startHour, endHour: Math.max(day.endHour, startHour + 1) })
                    }
                  />
                  <SelectField
                    groupLabel={label}
                    label="Até"
                    options={hourOptions(day.startHour + 1, 24)}
                    value={day.endHour}
                    onChange={(endHour) => update(weekday, { endHour })}
                  />
                </div>
              ) : (
                <span className="row-end">Sem atendimento</span>
              )}
            </li>
          );
        })}
      </ul>
      {hasTriedEmpty && openDays.length === 0 && <FormError>Escolha pelo menos um dia de atendimento.</FormError>}
      {error && <FormError>{error}</FormError>}
      <div className="form-actions">
        <SubmitButton isPending={isPending}>Salvar janela</SubmitButton>
      </div>
    </form>
  );
}
