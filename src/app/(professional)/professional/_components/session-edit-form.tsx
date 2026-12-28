"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormError, SubmitButton, TextField } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { ApiError, callApi } from "@/lib/api-client";
import type { PlannedTopic } from "@/modules/professional/planned-content";
import type { SessionFormProps } from "./end-series-form";
import { SlotPicker, type SlotChoice } from "./slot-picker";
import { StudentFields, useStudentEntries } from "./student-fields";

const describePlan = (planned: PlannedTopic[]) =>
  planned.length > 0
    ? `Vazio, usa o plano do aluno: ${planned.map(({ title }) => title).join("; ")}. O que você escrever vale só nesta data.`
    : undefined;

export function SessionEditForm({ session, close, back }: SessionFormProps) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const [choice, setChoice] = useState<SlotChoice | null>({ date: session.date, hour: session.hour });
  const [content, setContent] = useState(session.content ?? "");
  const [description, setDescription] = useState(session.description ?? "");
  const students = useStudentEntries(session.students);
  const usesDescription = session.students.length === 0;

  async function save() {
    if (!choice) throw new ApiError("slot", "Escolha um horário livre.");
    const identification = usesDescription ? { description } : { studentIds: await students.resolveIds() };
    await callApi("PATCH", `professional/sessions/${session.ref}`, { ...choice, content, ...identification });
    close();
    router.refresh();
    notify("Monitoria alterada.");
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(save);
  }

  return (
    <form className="form" noValidate onSubmit={handleSubmit}>
      {session.seriesId && <p className="field-hint">A mudança vale só para esta data.</p>}
      <TextField
        label="Conteúdo"
        hint={describePlan(session.planned)}
        value={content}
        maxLength={500}
        data-autofocus
        onChange={(event) => setContent(event.target.value)}
      />
      {usesDescription ? (
        <TextField
          label="Descrição"
          hint="Não escreva o nome do aluno aqui."
          value={description}
          maxLength={120}
          onChange={(event) => setDescription(event.target.value)}
        />
      ) : (
        <StudentFields state={students} />
      )}
      <SlotPicker value={choice} onChange={setChoice} ownRef={session.ref} />
      {error && <FormError>{error}</FormError>}
      <div className="form-actions">
        <SubmitButton isPending={isPending}>Salvar alterações</SubmitButton>
        <button className="button button-quiet" type="button" onClick={back}>
          Voltar
        </button>
      </div>
    </form>
  );
}
