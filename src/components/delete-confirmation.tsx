"use client";

import { FormError, SubmitButton } from "./form";
import { useSave } from "./use-save";
import { focusViewTitle } from "./view-title";

type DeleteConfirmationProps = {
  label: string;
  message: string;
  doneMessage: string;
  onConfirm: () => Promise<unknown>;
  close: () => void;
  back: () => void;
};

export function DeleteConfirmation({ label, message, doneMessage, onConfirm, close, back }: DeleteConfirmationProps) {
  const { save, isPending, error } = useSave();

  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        void save(onConfirm, doneMessage, () => {
          close();
          focusViewTitle();
        });
      }}
    >
      <p>{message} Isso não pode ser desfeito.</p>
      {error && <FormError>{error}</FormError>}
      <div className="form-actions">
        <SubmitButton isPending={isPending} pendingLabel="Excluindo" tone="danger">
          {label}
        </SubmitButton>
        <button className="button button-quiet" type="button" onClick={back}>
          Voltar
        </button>
      </div>
    </form>
  );
}
