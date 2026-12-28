"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { CheckField, ChoiceGroup, FormError, SubmitButton, TextAreaField, TextField } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { callApi } from "@/lib/api-client";
import type { GradedActivity, Participant, SessionRecord } from "@/modules/professional/occurrences";
import { ACTIVITY_KINDS, ACTIVITY_STATUSES, sessionName, toOptions } from "@/modules/professional/presentation";
import { plannedContent } from "@/modules/professional/planned-content";
import type { SessionFormProps } from "./end-series-form";

type ActivityInput = Omit<GradedActivity, "id">;
type ActivityDraft = ActivityInput & { key: number };

const toInput = ({ studentId, kind, status, supportScore, notes }: ActivityInput): ActivityInput => ({
  studentId,
  kind,
  status,
  supportScore,
  notes,
});

const OUTCOME_OPTIONS = toOptions<SessionRecord["outcome"]>({ completed: "Realizada", missed: "Falta" });
const KIND_OPTIONS = toOptions(ACTIVITY_KINDS);
const STATUS_OPTIONS = toOptions(ACTIVITY_STATUSES);

export function RecordForm({ session, close, back }: SessionFormProps) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const { record, students } = session;
  const [outcome, setOutcome] = useState(record?.outcome ?? "completed");
  const [workedContent, setWorkedContent] = useState((record ? record.workedContent : plannedContent(session)) ?? "");
  const [completesPlan, setCompletesPlan] = useState(true);
  const [notes, setNotes] = useState(record?.notes ?? "");
  const [absentIds, setAbsentIds] = useState(record?.outcome === "completed" ? record.absentStudentIds : []);
  const nextKey = useRef(record?.activities.length ?? 0);
  const [activities, setActivities] = useState<ActivityDraft[]>(
    () => record?.activities.map((activity, key) => ({ ...toInput(activity), key })) ?? [],
  );
  const isCompleted = outcome === "completed";

  const addActivity = () =>
    setActivities([
      ...activities,
      { key: nextKey.current++, studentId: students[0].id, kind: "exam", status: "pending", supportScore: null, notes: null },
    ]);
  const updateActivity = (key: number, changes: Partial<ActivityDraft>) =>
    setActivities(activities.map((activity) => (activity.key === key ? { ...activity, ...changes } : activity)));

  async function save() {
    await callApi("PUT", `professional/sessions/${session.ref}/record`, {
      outcome,
      workedContent: isCompleted ? workedContent : null,
      notes,
      absentStudentIds: isCompleted ? absentIds : [],
      completesPlan: completesPlan && session.planned.length > 0,
      activities: activities.map(toInput),
    });
    close();
    router.refresh();
    notify(`Registro salvo: ${sessionName(session)}.`);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(save);
  }

  return (
    <form className="form" noValidate onSubmit={handleSubmit}>
      <ChoiceGroup legend="Como foi a monitoria?" options={OUTCOME_OPTIONS} value={outcome} onChange={setOutcome} even />
      {isCompleted && (
        <TextField
          label="Conteúdo trabalhado"
          value={workedContent}
          maxLength={500}
          onChange={(event) => setWorkedContent(event.target.value)}
        />
      )}
      {isCompleted && session.planned.length > 0 && (
        <CheckField
          label={`Concluir no plano: ${session.planned.map(({ title }) => title).join("; ")}`}
          checked={completesPlan}
          onChange={setCompletesPlan}
        />
      )}
      {isCompleted && students.length > 1 && (
        <fieldset>
          <legend className="field-label">Quem faltou?</legend>
          {students.map(({ id, fullName }) => (
            <CheckField
              key={id}
              label={fullName}
              checked={absentIds.includes(id)}
              onChange={(isAbsent) =>
                setAbsentIds(isAbsent ? [...absentIds, id] : absentIds.filter((absentId) => absentId !== id))
              }
            />
          ))}
        </fieldset>
      )}
      <TextAreaField
        label="Observações"
        hint={students.length > 1 ? "Aparecem no histórico de todos os participantes." : undefined}
        value={notes}
        maxLength={2000}
        onChange={(event) => setNotes(event.target.value)}
      />
      {activities.map((activity, index) => (
        <ActivityFields
          key={activity.key}
          number={index + 1}
          activity={activity}
          students={students}
          onChange={(changes) => updateActivity(activity.key, changes)}
          onRemove={() => setActivities(activities.filter(({ key }) => key !== activity.key))}
        />
      ))}
      {students.length > 0 && (
        <button className="button button-quiet justify-self-start" type="button" onClick={addActivity}>
          Adicionar atividade avaliativa
        </button>
      )}
      {error && <FormError>{error}</FormError>}
      <div className="form-actions">
        <SubmitButton isPending={isPending}>Salvar registro</SubmitButton>
        <button className="button button-quiet" type="button" onClick={back}>
          Voltar
        </button>
      </div>
    </form>
  );
}

type ActivityFieldsProps = {
  number: number;
  activity: ActivityDraft;
  students: Participant[];
  onChange: (changes: Partial<ActivityDraft>) => void;
  onRemove: () => void;
};

function ActivityFields({ number, activity, students, onChange, onRemove }: ActivityFieldsProps) {
  return (
    <section className="grid gap-4 border-t border-(--color-line) pt-4" aria-label={`Atividade avaliativa ${number}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="field-label">Atividade avaliativa {number}</h3>
        <button
          className="button button-quiet button-compact"
          type="button"
          aria-label={`Remover atividade avaliativa ${number}`}
          onClick={onRemove}
        >
          Remover
        </button>
      </div>
      {students.length > 1 && (
        <ChoiceGroup
          legend="De quem?"
          options={students.map(({ id, fullName }) => ({ value: id, label: fullName }))}
          value={activity.studentId}
          onChange={(studentId) => onChange({ studentId })}
        />
      )}
      <ChoiceGroup legend="Tipo" options={KIND_OPTIONS} value={activity.kind} onChange={(kind) => onChange({ kind })} />
      <ChoiceGroup
        legend="Situação"
        options={STATUS_OPTIONS}
        value={activity.status}
        onChange={(status) => onChange({ status })}
      />
      <TextField
        label="Pontuação de apoio (opcional)"
        value={activity.supportScore ?? ""}
        maxLength={40}
        onChange={(event) => onChange({ supportScore: event.target.value })}
      />
      <TextField
        label="Anotação (opcional)"
        value={activity.notes ?? ""}
        maxLength={500}
        onChange={(event) => onChange({ notes: event.target.value })}
      />
    </section>
  );
}
