"use client";

import Link from "next/link";
import { FormError } from "@/components/form";
import { useSave } from "@/components/use-save";
import { focusViewTitle } from "@/components/view-title";
import { callApi } from "@/lib/api-client";
import { formatDayTitle } from "@/lib/date-format";
import type { PendingActivity } from "@/modules/professional/history";
import { ACTIVITY_KINDS } from "@/modules/professional/presentation";

export function PendingActivityList({ activities }: { activities: PendingActivity[] }) {
  const { save, isPending, error } = useSave();

  function deliver({ id, kind }: PendingActivity) {
    const setStatus = (status: "pending" | "delivered") =>
      callApi("PATCH", `professional/graded-activities/${id}`, { status });
    void save(
      () => setStatus("delivered"),
      `${ACTIVITY_KINDS[kind]}: entregue.`,
      focusViewTitle,
      () => setStatus("pending"),
    );
  }

  return (
    <section className="panel" aria-label="Lista de atividades pendentes">
      <ul className="rows">
        {activities.map((activity) => {
          const { id, kind, student, date, supportScore, notes } = activity;
          return (
            <li className="row flex-wrap" key={id}>
              <div className="row-main basis-48 wrap-anywhere">
                <Link className="underline underline-offset-4" href={`/professional/students/${student.id}`}>
                  {student.fullName}
                </Link>
                <small>
                  {ACTIVITY_KINDS[kind]}. {formatDayTitle(date)}.{supportScore && ` Apoio: ${supportScore}.`}
                </small>
                {notes && <small>{notes}</small>}
              </div>
              <button
                className="button button-secondary button-compact"
                type="button"
                aria-label={`Marcar como entregue: ${ACTIVITY_KINDS[kind]} de ${student.fullName}`}
                aria-disabled={isPending}
                onClick={() => deliver(activity)}
              >
                Marcar como entregue
              </button>
            </li>
          );
        })}
      </ul>
      {error && <FormError>{error}</FormError>}
    </section>
  );
}
