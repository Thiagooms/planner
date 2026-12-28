"use client";

import { Dialog } from "@/components/dialog";
import { FormError, SubmitButton } from "@/components/form";
import { useSubmit } from "@/components/use-submit";
import { formatSlot } from "@/lib/date-format";
import type { Occurrence } from "@/modules/professional/occurrences";

type PushConfirmDialogProps = {
  title: string;
  studentId: string;
  sessions: Occurrence[];
  onConfirm: () => Promise<void>;
  onClose: () => void;
};

export function PushConfirmDialog({ title, studentId, sessions, onConfirm, onClose }: PushConfirmDialogProps) {
  const { submit, isPending, error } = useSubmit();
  const othersIn = ({ students }: Occurrence) =>
    students
      .filter(({ id }) => id !== studentId)
      .map(({ fullName }) => fullName)
      .join(", ");

  return (
    <Dialog title="Empurrar conteúdo" onClose={onClose}>
      {(close) => (
        <form
          className="form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(onConfirm);
          }}
        >
          <p>Empurrar {title} muda o conteúdo de monitorias com outros alunos:</p>
          <ul className="grid gap-2">
            {sessions.map((session) => (
              <li key={session.ref}>
                {formatSlot(session.date, session.hour)}, com {othersIn(session)}
              </li>
            ))}
          </ul>
          <p className="field-hint">O plano dos outros alunos não muda.</p>
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending} pendingLabel="Empurrando">
              Empurrar assim mesmo
            </SubmitButton>
            <button className="button button-quiet" type="button" onClick={close}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
