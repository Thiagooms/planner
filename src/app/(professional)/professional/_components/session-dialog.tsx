"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Dialog } from "@/components/dialog";
import { FormError } from "@/components/form";
import { useSubmit } from "@/components/use-submit";
import { clockInSaoPaulo } from "@/lib/calendar";
import { formatSlot } from "@/lib/date-format";
import type { Material } from "@/modules/professional/occurrences";
import type { PlannedOccurrence } from "@/modules/professional/planned-content";
import {
  ACTIVITY_KINDS,
  ACTIVITY_STATUSES,
  kindDescription,
  sessionName,
  sessionState,
  sessionTopic,
  STATES,
} from "@/modules/professional/presentation";
import { EndSeriesForm } from "./end-series-form";
import { MaterialsEditor } from "./materials-editor";
import { RecordForm } from "./record-form";
import { SessionEditForm } from "./session-edit-form";
import { useSessionActions } from "./use-session-actions";

type Mode = "details" | "record" | "edit" | "end";

export function SessionDialog({ session, onClose }: { session: PlannedOccurrence; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>("details");
  const [materials, setMaterials] = useState(session.materials);
  const back = () => setMode("details");

  return (
    <Dialog title={sessionName(session)} step={mode} onClose={onClose}>
      {(close) => {
        const props = { session, close, back };
        if (mode === "record") return <RecordForm {...props} />;
        if (mode === "edit") return <SessionEditForm {...props} />;
        if (mode === "end") return <EndSeriesForm {...props} />;
        return <SessionDetails {...{ session, materials, setMaterials, close, setMode }} />;
      }}
    </Dialog>
  );
}

type SessionDetailsProps = {
  session: PlannedOccurrence;
  materials: Material[];
  setMaterials: Dispatch<SetStateAction<Material[]>>;
  close: () => void;
  setMode: (mode: Mode) => void;
};

function SessionDetails({ session, materials, setMaterials, close, setMode }: SessionDetailsProps) {
  const { setState, undoState } = useSessionActions();
  const { submit, error } = useSubmit();
  const state = sessionState(session);
  const isFuture = session.date > clockInSaoPaulo().date;
  const { record, students } = session;

  const run = (action: () => Promise<void>) =>
    submit(async () => {
      await action();
      close();
    });

  return (
    <div className="form">
      <div className="grid gap-1">
        <p>{formatSlot(session.date, session.hour)}</p>
        <p className="panel-note">
          {kindDescription(session)}. {STATES[state].label}.
        </p>
      </div>
      {students.length > 1 && (
        <Detail label="Alunos">
          {students
            .map(({ id, fullName }) => (record?.absentStudentIds.includes(id) ? `${fullName} (faltou)` : fullName))
            .join(", ")}
        </Detail>
      )}
      <Detail label="Conteúdo">{describeContent(session)}</Detail>
      {record?.notes && <Detail label="Observações">{record.notes}</Detail>}
      {record && record.activities.length > 0 && (
        <Detail label="Atividades avaliativas">
          {record.activities
            .map(({ kind, status }) => `${ACTIVITY_KINDS[kind]}, ${ACTIVITY_STATUSES[status].toLowerCase()}`)
            .join("; ")}
        </Detail>
      )}
      {state !== "cancelled" && (
        <MaterialsEditor sessionRef={session.ref} materials={materials} setMaterials={setMaterials} />
      )}
      {state === "planned" && isFuture && (
        <p className="field-hint">O registro fica disponível no dia da monitoria.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {state === "planned" && !isFuture && (
          <button className="button button-primary" type="button" onClick={() => setMode("record")}>
            Registrar
          </button>
        )}
        {state === "planned" && (
          <>
            <button className="button button-secondary" type="button" onClick={() => setMode("edit")}>
              Editar ou remarcar
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => run(() => setState(session, "cancelled"))}
            >
              Cancelar monitoria
            </button>
          </>
        )}
        {record && (
          <button className="button button-primary" type="button" onClick={() => setMode("record")}>
            Editar registro
          </button>
        )}
        {state !== "planned" && (
          <button className="button button-secondary" type="button" onClick={() => run(() => undoState(session, state))}>
            Voltar para prevista
          </button>
        )}
        {session.seriesId && (
          <button className="button button-quiet" type="button" onClick={() => setMode("end")}>
            Encerrar recorrência
          </button>
        )}
      </div>
      {record && <p className="field-hint">Voltar para prevista apaga o registro desta monitoria.</p>}
      {error && <FormError>{error}</FormError>}
    </div>
  );
}

function describeContent(session: PlannedOccurrence) {
  const { record, content, planned, students } = session;
  if (record || content || planned.length === 0) return sessionTopic(session);
  if (students.length === 1) return `${sessionTopic(session)} (do plano do aluno)`;
  return students
    .map(({ id, fullName }) => {
      const topic = planned.find(({ studentId }) => studentId === id);
      return `${fullName}: ${topic?.title ?? "sem conteúdo no plano"}`;
    })
    .join("\n");
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="field-label">{label}</p>
      <p className="whitespace-pre-line wrap-anywhere">{children}</p>
    </div>
  );
}
