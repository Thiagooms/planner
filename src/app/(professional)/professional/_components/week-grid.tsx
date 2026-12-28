"use client";

import { Icon } from "@/components/icon";
import { formatShortDate, formatWeekday } from "@/lib/date-format";
import type { AgendaDay, Slot } from "@/modules/professional/agenda";
import { KINDS, sessionName, sessionState, STATES } from "@/modules/professional/presentation";
import { useAgenda } from "./agenda-provider";

const COLUMNS = 4;

export function WeekGrid({ days, today }: { days: AgendaDay[]; today: string }) {
  const openDays = days.filter(({ slots }) => slots.length > 0);
  const hours = [...new Set(openDays.flatMap(({ slots }) => slots.map(({ hour }) => hour)))].sort((a, b) => a - b);

  if (openDays.length === 0) {
    return (
      <section className="panel message">
        <p>Nenhum horário de atendimento nesta semana.</p>
      </section>
    );
  }

  return (
    <div className="panel week" data-hours={hours.length > COLUMNS ? "inside" : undefined}>
      <div className="week-hours" aria-hidden="true">
        {hours.map((hour) => (
          <span key={hour}>{hour}h</span>
        ))}
      </div>
      {openDays.map((day) => (
        <section
          className="week-day"
          key={day.date}
          data-today={day.date === today ? "" : undefined}
          aria-label={`${formatWeekday(day.date)}, ${formatShortDate(day.date)}`}
        >
          <h2 className="week-day-name">
            {formatWeekday(day.date)} <span>{formatShortDate(day.date)}</span>
          </h2>
          <ul className="week-slots">
            {hours.map((hour) => {
              const slot = day.slots.find((candidate) => candidate.hour === hour);
              return <li key={hour}>{slot && <SlotCell date={day.date} slot={slot} />}</li>;
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SlotCell({ date, slot }: { date: string; slot: Slot }) {
  const { openNewSession, openSession } = useAgenda();
  const place = `${formatWeekday(date)}, ${slot.hour}h`;
  const hourLabel = (
    <span className="slot-hour" aria-hidden="true">
      {slot.hour}h
    </span>
  );

  if (slot.status === "blocked") {
    return (
      <div className="slot" data-state="blocked">
        {hourLabel}
        <Icon name="lock" />
        <span className="slot-label">
          <span className="sr-only">{place}, </span>Bloqueado
          {slot.reason && <span className="sr-only">, {slot.reason}</span>}
        </span>
      </div>
    );
  }
  if (slot.status === "free") {
    return (
      <button
        className="slot"
        type="button"
        data-state="free"
        aria-label={`${place}, livre. Marcar monitoria`}
        onClick={() => openNewSession({ date, hour: slot.hour })}
      >
        {hourLabel}
        <Icon name="plus" />
        <span>Livre</span>
      </button>
    );
  }

  const { session } = slot;
  const name = sessionName(session);
  const [firstName, ...lastNames] = name.split(" ");
  const kind = KINDS[session.kind];
  const state = sessionState(session);
  const { label, icon } = STATES[state];
  return (
    <button
      className="slot"
      type="button"
      data-state="booked"
      data-kind={kind.group}
      data-status={state}
      aria-label={`${place}, ${name} ${kind.label}, ${label.toLowerCase()}. Abrir monitoria`}
      onClick={() => openSession(session)}
    >
      {hourLabel}
      <span className="slot-name">
        {firstName} <span className="slot-last">{lastNames.join(" ")}</span>
      </span>
      <span className="slot-marks">
        <Icon name={kind.icon} />
        <span className="slot-text">{kind.label}</span>
        {icon && <Icon name={icon} />}
      </span>
    </button>
  );
}
