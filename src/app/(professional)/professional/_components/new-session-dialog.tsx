"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { CheckField, ChoiceGroup, FormError, SubmitButton, TextField } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { ApiError, callApi } from "@/lib/api-client";
import { formatSlot } from "@/lib/date-format";
import type { Participant, SessionKind } from "@/modules/professional/occurrences";
import { KINDS } from "@/modules/professional/presentation";
import { SlotPicker, type SlotChoice } from "./slot-picker";
import { StudentFields, useStudentEntries } from "./student-fields";

const NO_STUDENTS: Participant[] = [];
const KIND_OPTIONS = (Object.keys(KINDS) as SessionKind[]).map((value) => ({ value, label: KINDS[value].label }));
const REPEAT_OPTIONS = [
  { value: 1, label: "Toda semana" },
  { value: 2, label: "A cada duas semanas" },
];

export function NewSessionDialog({ slot, onClose }: { slot: SlotChoice | null; onClose: () => void }) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const [choice, setChoice] = useState<SlotChoice | null>(slot);
  const [kind, setKind] = useState<SessionKind>("fixed_support");
  const [intervalWeeks, setIntervalWeeks] = useState(1);
  const [isUnlinked, setIsUnlinked] = useState(false);
  const [description, setDescription] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const students = useStudentEntries(NO_STUDENTS);

  const isRecurring = KINDS[kind].group === "recurring";
  const usesDescription = !isRecurring && isUnlinked;
  const identification = usesDescription ? description : students.entries.join("");

  async function save(close: () => void) {
    if (!choice) throw new ApiError("slot", "Escolha um horário livre.");
    const studentIds = usesDescription ? [] : await students.resolveIds();
    if (isRecurring) {
      const series = { kind, startDate: choice.date, hour: choice.hour, intervalWeeks, studentIds };
      await callApi("POST", "professional/series", series);
    } else {
      const session = { ...choice, kind, studentIds, description: usesDescription ? description : null };
      await callApi("POST", "professional/sessions", session);
    }
    close();
    router.refresh();
    notify(`Monitoria marcada: ${formatSlot(choice.date, choice.hour)}.`);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    if (!identification.trim()) {
      setFieldError(usesDescription ? "Descreva a monitoria." : "Escreva o nome do aluno.");
      event.currentTarget.querySelector<HTMLInputElement>("[data-identification] input")?.focus();
      return;
    }
    setFieldError(undefined);
    void submit(() => save(close));
  }

  const visibleError = identification.trim() ? undefined : fieldError;

  return (
    <Dialog title="Nova monitoria" onClose={onClose}>
      {(close) => (
        <form className="form" noValidate onSubmit={(event) => handleSubmit(event, close)}>
          <SlotPicker value={choice} onChange={setChoice} />
          <div data-identification>
            {usesDescription ? (
              <TextField
                label="Descrição"
                hint="Não escreva o nome do aluno aqui."
                value={description}
                maxLength={120}
                onChange={(event) => setDescription(event.target.value)}
                error={visibleError}
              />
            ) : (
              <StudentFields state={students} error={visibleError} autoFocus />
            )}
          </div>
          <ChoiceGroup legend="Tipo" options={KIND_OPTIONS} value={kind} onChange={setKind} />
          {isRecurring ? (
            <ChoiceGroup legend="Repetir" options={REPEAT_OPTIONS} value={intervalWeeks} onChange={setIntervalWeeks} />
          ) : (
            <CheckField label="Não guardar no histórico do aluno" checked={isUnlinked} onChange={setIsUnlinked} />
          )}
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending} pendingLabel="Marcando">
              Marcar monitoria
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
