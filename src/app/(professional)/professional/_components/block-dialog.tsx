"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { CheckField, FormError, SubmitButton, TextField } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { ApiError, callApi } from "@/lib/api-client";
import type { Occurrence } from "@/modules/professional/occurrences";
import { sessionName } from "@/modules/professional/presentation";

const WHOLE_DAY = { startHour: 0, endHour: 24 };

export function BlockDialog({ date: initialDate, onClose }: { date: string; onClose: () => void }) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const [date, setDate] = useState(initialDate);
  const [isWholeDay, setIsWholeDay] = useState(true);
  const [startHour, setStartHour] = useState("16");
  const [endHour, setEndHour] = useState("17");
  const [reason, setReason] = useState("");
  const [affected, setAffected] = useState<Occurrence[]>([]);

  const change = <Value,>(set: (value: Value) => void) => (value: Value) => {
    setAffected([]);
    set(value);
  };

  async function save(close: () => void) {
    const period = isWholeDay ? WHOLE_DAY : { startHour: Number(startHour), endHour: Number(endHour) };
    const confirmedRefs = affected.map(({ ref }) => ref);
    try {
      await callApi("POST", "professional/blocks", { date, ...period, reason, confirmedRefs });
    } catch (failure) {
      if (!(failure instanceof ApiError) || failure.code !== "confirmation_required") throw failure;
      setAffected((failure.details as { sessions: Occurrence[] }).sessions);
      return;
    }
    close();
    router.refresh();
    notify("Período bloqueado.");
  }

  function handleSubmit(event: FormEvent, close: () => void) {
    event.preventDefault();
    void submit(() => save(close));
  }

  return (
    <Dialog title="Bloquear período" onClose={onClose}>
      {(close) => (
        <form className="form" onSubmit={(event) => handleSubmit(event, close)}>
          <TextField
            label="Dia"
            type="date"
            required
            value={date}
            onChange={(event) => change(setDate)(event.target.value)}
          />
          <CheckField label="Dia inteiro" checked={isWholeDay} onChange={change(setIsWholeDay)} />
          {!isWholeDay && (
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label="Das (hora)"
                type="number"
                min={0}
                max={23}
                required
                value={startHour}
                onChange={(event) => change(setStartHour)(event.target.value)}
              />
              <TextField
                label="Até (hora)"
                type="number"
                min={1}
                max={24}
                required
                value={endHour}
                onChange={(event) => change(setEndHour)(event.target.value)}
              />
            </div>
          )}
          <TextField
            label="Motivo (opcional)"
            value={reason}
            maxLength={120}
            onChange={(event) => setReason(event.target.value)}
          />
          {affected.length > 0 && (
            <div role="alert" className="grid gap-2">
              <p className="field-label">Estas monitorias serão canceladas:</p>
              <ul>
                {affected.map((session) => (
                  <li key={session.ref}>
                    {session.hour}h, {sessionName(session)}
                  </li>
                ))}
              </ul>
              <p className="field-hint">Remover o bloqueio não traz as monitorias de volta sozinho.</p>
            </div>
          )}
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending} pendingLabel="Bloqueando" tone={affected.length > 0 ? "danger" : "primary"}>
              {affected.length > 0 ? "Bloquear e cancelar monitorias" : "Bloquear período"}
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
