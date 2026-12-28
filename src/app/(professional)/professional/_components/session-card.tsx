"use client";

import { useEffect, useRef } from "react";
import { FormError } from "@/components/form";
import { Icon } from "@/components/icon";
import { useSubmit } from "@/components/use-submit";
import { clockInSaoPaulo } from "@/lib/calendar";
import { formatDayTitle } from "@/lib/date-format";
import type { PlannedOccurrence } from "@/modules/professional/planned-content";
import {
  kindDescription,
  KINDS,
  sessionName,
  sessionState,
  sessionTopic,
  STATES,
} from "@/modules/professional/presentation";
import { useAgenda } from "./agenda-provider";
import { useSessionActions } from "./use-session-actions";

const RECORD_STATES = ["done", "absent", "cancelled"] as const;

export function SessionCard({ session, showDate = false }: { session: PlannedOccurrence; showDate?: boolean }) {
  const { openSession } = useAgenda();
  const { setState } = useSessionActions();
  const { submit, isPending, error } = useSubmit();
  const state = sessionState(session);
  const footer = useRef<HTMLDivElement>(null);
  const shownState = useRef(state);
  const name = sessionName(session);
  const kind = KINDS[session.kind];
  const { label, icon } = STATES[state];
  const isFuture = session.date > clockInSaoPaulo().date;
  const nextStates = RECORD_STATES.filter((next) => !isFuture || next === "cancelled");

  useEffect(() => {
    if (shownState.current === state) return;
    shownState.current = state;
    if (document.activeElement === document.body) footer.current?.querySelector("button")?.focus();
  }, [state]);

  return (
    <article className="session" data-kind={kind.group} data-status={state}>
      <time className="window-badge" dateTime={`${session.hour}:00`}>
        {session.hour}h
      </time>
      <div>
        <h3 className="session-name">{name}</h3>
        <p className="session-topic">
          {showDate && `${formatDayTitle(session.date)}. `}
          {sessionTopic(session)}
        </p>
        <p className="session-kind">
          <Icon name={kind.icon} />
          {kindDescription(session)}
        </p>
      </div>
      <div className="session-footer" ref={footer}>
        {state === "planned" ? (
          <div className="record-actions" role="group" aria-label={`Situação da monitoria de ${name}`}>
            {nextStates.map((next) => (
              <button
                className="button button-secondary button-compact"
                key={next}
                type="button"
                aria-disabled={isPending}
                onClick={() => submit(() => setState(session, next))}
              >
                {STATES[next].label}
              </button>
            ))}
            <button
              className="button button-secondary button-compact"
              type="button"
              aria-label={`Abrir a monitoria de ${name}`}
              onClick={() => openSession(session)}
            >
              Abrir
            </button>
          </div>
        ) : (
          <>
            <p className="session-status">
              {icon && <Icon name={icon} />}
              {label}
            </p>
            <button
              className="button button-quiet button-compact"
              type="button"
              aria-label={`Alterar a monitoria de ${name}`}
              onClick={() => openSession(session)}
            >
              Alterar
            </button>
          </>
        )}
      </div>
      {error && (
        <div className="col-span-full">
          <FormError>{error}</FormError>
        </div>
      )}
    </article>
  );
}
