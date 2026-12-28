"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FormError } from "@/components/form";
import { Icon } from "@/components/icon";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { ApiError, callApi, errorMessage } from "@/lib/api-client";
import { formatShortDate } from "@/lib/date-format";
import type { Occurrence } from "@/modules/professional/occurrences";
import type { StudentPlan } from "@/modules/professional/plans";
import { AddTopicsForm } from "./add-topics-form";
import { PushConfirmDialog } from "./push-confirm-dialog";
import { TopicDialog, type EditedTopic } from "./topic-dialog";

type Topic = { id: string; title: string };
type Push = { topic: Topic; ref: string };
type PlanPanelProps = { studentId: string; plan: StudentPlan; today: string };

export function PlanPanel({ studentId, plan, today }: PlanPanelProps) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const [editing, setEditing] = useState<EditedTopic | null>(null);
  const [confirming, setConfirming] = useState<(Push & { sessions: Occurrence[] }) | null>(null);
  const panel = useRef<HTMLElement>(null);
  const focusTarget = useRef<string | null>(null);

  const { completed, slots, undated } = plan;
  const pending = [...slots.flatMap(({ topic }) => (topic ? [topic] : [])), ...undated];
  const isEmpty = completed.length + slots.length + undated.length === 0;

  useEffect(() => {
    if (!focusTarget.current) return;
    const target = focusTarget.current;
    panel.current?.querySelector<HTMLElement>(`:is([data-row="${target}"], [data-ref="${target}"]) button`)?.focus();
    focusTarget.current = null;
  }, [plan]);

  const gapPath = (ref: string) => `professional/students/${studentId}/plan/gaps/${ref}`;

  async function undo(ref: string) {
    await callApi("DELETE", gapPath(ref));
    focusTarget.current = ref;
    router.refresh();
  }

  async function push({ topic, ref }: Push, confirmedRefs: string[] = []) {
    try {
      await callApi("PUT", gapPath(ref), { confirmedRefs });
    } catch (failure) {
      if (!(failure instanceof ApiError) || failure.code !== "confirmation_required") throw failure;
      setConfirming({ topic, ref, sessions: (failure.details as { sessions: Occurrence[] }).sessions });
      return;
    }
    setConfirming(null);
    focusTarget.current = topic.id;
    router.refresh();
    notify(`${topic.title} e os conteúdos seguintes foram empurrados.`, () => {
      undo(ref).catch((failure) => notify(errorMessage(failure)));
    });
  }

  const edit = (topic: Topic) =>
    setEditing({
      ...topic,
      studentId,
      position: pending.findIndex(({ id }) => id === topic.id) + 1,
      total: pending.length,
    });

  const editButton = (topic: Topic) => (
    <button
      className="button button-quiet button-compact"
      type="button"
      aria-label={`Editar ${topic.title}`}
      onClick={() => edit(topic)}
    >
      Editar
    </button>
  );

  return (
    <section className="panel plan-panel" aria-labelledby="plan-title" ref={panel}>
      <div className="panel-header">
        <h2 className="display panel-title" id="plan-title" tabIndex={-1}>
          Plano do aluno
        </h2>
      </div>
      {isEmpty ? (
        <p className="panel-note">
          Escreva os conteúdos na ordem em que serão trabalhados. Cada monitoria marcada recebe o próximo da lista.
        </p>
      ) : (
        <>
          <div className="plan-head" aria-hidden="true">
            <span>Monitoria</span>
            <span>Conteúdo</span>
          </div>
          <ol className="plan">
            {completed.map(({ id, title, date, hour }) => (
              <li className="plan-row" key={id} data-done="">
                <PlanDate date={date} detail={`${hour}h`} />
                <div className="plan-topic">
                  <span className="wrap-anywhere">
                    {title}
                    <span className="sr-only">, concluído</span>
                  </span>
                  <Icon name="check" />
                </div>
              </li>
            ))}
            {slots.map(({ session, status, topic }) => (
              <li
                className="plan-row"
                key={topic?.id ?? session.ref}
                data-row={topic?.id ?? session.ref}
                data-ref={session.ref}
                data-gap={topic ? undefined : ""}
              >
                <PlanDate
                  date={session.date}
                  detail={session.date < today ? `${session.hour}h, sem registro` : `${session.hour}h`}
                />
                <div className="plan-topic">
                  <span className="wrap-anywhere">{topic?.title ?? describeGap(status, session.content)}</span>
                  {topic && editButton(topic)}
                  {topic && (
                    <button
                      className="button button-quiet button-compact"
                      type="button"
                      aria-label={`Empurrar ${topic.title}`}
                      aria-disabled={isPending}
                      onClick={() => submit(() => push({ topic, ref: session.ref }))}
                    >
                      <Icon name="push" />
                      Empurrar
                    </button>
                  )}
                  {status === "skipped" && (
                    <button
                      className="button button-quiet button-compact"
                      type="button"
                      aria-label={`Desfazer o espaço livre de ${formatShortDate(session.date)}`}
                      aria-disabled={isPending}
                      onClick={() => submit(() => undo(session.ref))}
                    >
                      <Icon name="undo" />
                      Desfazer
                    </button>
                  )}
                </div>
              </li>
            ))}
            {undated.map((topic) => (
              <li className="plan-row" key={topic.id} data-row={topic.id} data-undated="">
                <div className="plan-date">Sem data</div>
                <div className="plan-topic">
                  <span className="wrap-anywhere">{topic.title}</span>
                  {editButton(topic)}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
      {error && <FormError>{error}</FormError>}
      <AddTopicsForm studentId={studentId} />
      {editing && <TopicDialog topic={editing} onClose={() => setEditing(null)} />}
      {confirming && (
        <PushConfirmDialog
          title={confirming.topic.title}
          studentId={studentId}
          sessions={confirming.sessions}
          onConfirm={() => push(confirming, confirming.sessions.map(({ ref }) => ref))}
          onClose={() => setConfirming(null)}
        />
      )}
    </section>
  );
}

function PlanDate({ date, detail }: { date: string; detail: string }) {
  return (
    <div className="plan-date">
      <time dateTime={date}>{formatShortDate(date)}</time>
      <small>{detail}</small>
    </div>
  );
}

function describeGap(status: string, content: string | null) {
  if (status === "own_content") return `${content} (só nesta data)`;
  return status === "skipped" ? "Livre" : "Sem conteúdo";
}
