"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { ChoiceGroup, FormError } from "@/components/form";
import { callApi, errorMessage } from "@/lib/api-client";
import { addDays, clockInSaoPaulo, type IsoDate } from "@/lib/calendar";
import { formatDayChoice, formatPeriod } from "@/lib/date-format";
import type { AgendaDay, Slot } from "@/modules/professional/agenda";

export type SlotChoice = { date: IsoDate; hour: number };

type WeekChoice = { days: AgendaDay[]; choice: SlotChoice | null };
type SlotPickerProps = { value: SlotChoice | null; onChange: (value: SlotChoice | null) => void; ownRef?: string };

const WEEKS_TO_SEARCH = 6;

const fetchWeek = (date: IsoDate) => callApi<AgendaDay[]>("GET", `professional/agenda/week?date=${date}`);

const isAvailableFor = (ownRef?: string) => (slot: Slot) =>
  slot.status === "free" || (slot.status === "busy" && ownRef !== undefined && slot.session.ref === ownRef);

function firstAvailable(days: AgendaDay[], isAvailable: (slot: Slot) => boolean, after?: SlotChoice) {
  const choices = days.flatMap(({ date, slots }) => slots.filter(isAvailable).map(({ hour }) => ({ date, hour })));
  return choices.find(({ date, hour }) => !after || date > after.date || (date === after.date && hour > after.hour)) ?? null;
}

async function findInitialWeek(value: SlotChoice | null): Promise<WeekChoice> {
  if (value) return { days: await fetchWeek(value.date), choice: value };
  const now = clockInSaoPaulo();
  let days: AgendaDay[] = [];
  for (let offset = 0; offset < WEEKS_TO_SEARCH; offset++) {
    days = await fetchWeek(addDays(now.date, offset * 7));
    const choice = firstAvailable(days, isAvailableFor(), now);
    if (choice) return { days, choice };
  }
  return { days, choice: null };
}

export function SlotPicker({ value, onChange, ownRef }: SlotPickerProps) {
  const [week, setWeek] = useState<AgendaDay[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState<IsoDate | null>(value?.date ?? null);

  const isAvailable = isAvailableFor(ownRef);

  function show({ days, choice }: WeekChoice) {
    setError(null);
    setWeek(days);
    setDate(choice?.date ?? days.find(({ slots }) => slots.length > 0)?.date ?? null);
    onChange(choice);
  }

  const showInitial = useEffectEvent(show);
  const findInitial = useEffectEvent(() => findInitialWeek(value));
  useEffect(() => {
    findInitial().then(showInitial, (failure) => setError(errorMessage(failure)));
  }, []);

  async function moveWeek(days: number) {
    if (!week) return;
    try {
      const next = await fetchWeek(addDays(week[0].date, days));
      show({ days: next, choice: firstAvailable(next, isAvailable) });
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  function selectDate(nextDate: IsoDate) {
    const available = week?.find((day) => day.date === nextDate)?.slots.filter(isAvailable) ?? [];
    const slot = available.find(({ hour }) => hour === value?.hour) ?? available[0];
    setDate(nextDate);
    onChange(slot ? { date: nextDate, hour: slot.hour } : null);
  }

  if (!week) {
    return error ? <FormError>{error}</FormError> : <p role="status">Carregando horários</p>;
  }

  const openDays = week.filter(({ slots }) => slots.length > 0);
  const slots = openDays.find((day) => day.date === date)?.slots ?? [];

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-2">
        <button
          className="button button-quiet button-compact"
          type="button"
          onClick={() => moveWeek(-7)}
        >
          <span className="sr-only">Semana </span>Anterior
        </button>
        <span className="panel-note text-center" aria-live="polite">
          {formatPeriod(week[0].date, week[6].date)}
        </span>
        <button
          className="button button-quiet button-compact"
          type="button"
          onClick={() => moveWeek(7)}
        >
          Próxima<span className="sr-only"> semana</span>
        </button>
      </div>
      <ChoiceGroup
        legend="Dia"
        options={openDays.map((day) => ({ value: day.date, label: formatDayChoice(day.date) }))}
        value={date}
        onChange={selectDate}
      />
      <ChoiceGroup
        legend="Horário"
        options={slots.map((slot) => ({ value: slot.hour, label: `${slot.hour}h`, disabled: !isAvailable(slot) }))}
        value={value?.date === date ? value.hour : null}
        onChange={(hour) => date && onChange({ date, hour })}
      />
      {date && slots.length > 0 && !slots.some(isAvailable) && <p className="field-hint">Nenhum horário livre nesse dia.</p>}
      {error && <FormError>{error}</FormError>}
    </div>
  );
}
