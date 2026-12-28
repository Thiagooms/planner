"use client";

import { useRouter } from "next/navigation";
import { FormError, SubmitButton } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { callApi } from "@/lib/api-client";
import { formatDayTitle } from "@/lib/date-format";
import type { PlannedOccurrence } from "@/modules/professional/planned-content";

export type SessionFormProps = { session: PlannedOccurrence; close: () => void; back: () => void };

export function EndSeriesForm({ session, close, back }: SessionFormProps) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const fromDate = session.seriesDate ?? session.date;

  const end = async () => {
    await callApi("POST", `professional/series/${session.seriesId}/end`, { fromDate });
    close();
    router.refresh();
    notify("Recorrência encerrada.");
  };

  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        void submit(end);
      }}
    >
      <p>
        As monitorias desta recorrência deixam de existir a partir de {formatDayTitle(fromDate).toLowerCase()}. As
        anteriores e as já registradas continuam. Isso não pode ser desfeito.
      </p>
      {error && <FormError>{error}</FormError>}
      <div className="form-actions">
        <SubmitButton isPending={isPending} pendingLabel="Encerrando" tone="danger">
          Encerrar recorrência
        </SubmitButton>
        <button className="button button-quiet" type="button" onClick={back}>
          Voltar
        </button>
      </div>
    </form>
  );
}
