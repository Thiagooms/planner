"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { FormError, SubmitButton, TextField } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { callApi } from "@/lib/api-client";

export type StudentProfile = { id: string; fullName: string; englishLevel: string | null; originClass: string | null };

export function StudentButton({ label, student }: { label: string; student?: StudentProfile }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button className="button button-secondary" type="button" onClick={() => setIsOpen(true)}>
        {label}
      </button>
      {isOpen && <StudentDialog student={student} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function StudentDialog({ student, onClose }: { student?: StudentProfile; onClose: () => void }) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const [nameError, setNameError] = useState<string>();

  function handleSubmit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name)).trim();
    if (!read("fullName")) {
      setNameError("Escreva o nome do aluno.");
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    setNameError(undefined);
    const input = { fullName: read("fullName"), englishLevel: read("englishLevel"), originClass: read("originClass") };
    void submit(async () => {
      if (student) await callApi("PATCH", `professional/students/${student.id}`, input);
      else await callApi("POST", "professional/students", input);
      close();
      router.refresh();
      notify(student ? "Cadastro alterado." : "Aluno cadastrado.");
    });
  }

  return (
    <Dialog title={student ? "Editar cadastro" : "Novo aluno"} onClose={onClose}>
      {(close) => (
        <form className="form" noValidate onSubmit={(event) => handleSubmit(event, close)}>
          <TextField
            label="Nome completo"
            name="fullName"
            defaultValue={student?.fullName}
            maxLength={120}
            data-autofocus
            error={nameError}
          />
          <TextField
            label="Nível de inglês (opcional)"
            name="englishLevel"
            defaultValue={student?.englishLevel ?? ""}
            maxLength={40}
          />
          <TextField
            label="Turma de origem (opcional)"
            name="originClass"
            defaultValue={student?.originClass ?? ""}
            maxLength={80}
          />
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending}>Salvar</SubmitButton>
            <button className="button button-quiet" type="button" onClick={close}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
