"use client";

import { useState, type FormEvent } from "react";
import { DeleteConfirmation } from "@/components/delete-confirmation";
import { Dialog } from "@/components/dialog";
import { FormError, SubmitButton, TextField } from "@/components/form";
import { useSave } from "@/components/use-save";
import { callApi } from "@/lib/api-client";
import type { Semester } from "@/modules/academic/semesters";

type SemesterButtonProps = { label: string; semester?: Semester; tone?: "primary" | "secondary" };

export function SemesterButton({ label, semester, tone = "secondary" }: SemesterButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const onClose = () => {
    setIsOpen(false);
    setIsDeleting(false);
  };
  const title = semester ? "Editar semestre" : "Novo semestre";

  return (
    <>
      <button className={`button button-${tone}`} type="button" onClick={() => setIsOpen(true)}>
        {label}
      </button>
      {isOpen && (
        <Dialog
          title={isDeleting ? "Excluir semestre" : title}
          step={isDeleting ? "delete" : "edit"}
          onClose={onClose}
        >
          {(close) =>
            semester && isDeleting ? (
              <DeleteConfirmation
                label="Excluir semestre"
                message={`O semestre ${semester.name}, os dias sem aula e as disciplinas dele serão apagados, com avaliações, faltas, blocos de estudo e pendências.`}
                doneMessage="Semestre excluído."
                onConfirm={() => callApi("DELETE", `academic/semesters/${semester.id}`)}
                close={close}
                back={() => setIsDeleting(false)}
              />
            ) : (
              <SemesterForm semester={semester} close={close} onDelete={() => setIsDeleting(true)} />
            )
          }
        </Dialog>
      )}
    </>
  );
}

type SemesterFormProps = { semester?: Semester; close: () => void; onDelete: () => void };

function SemesterForm({ semester, close, onDelete }: SemesterFormProps) {
  const { save, isPending, error } = useSave();
  const [errors, setErrors] = useState<{ name?: string; startsOn?: string; endsOn?: string }>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const [name, startsOn, endsOn] = ["name", "startsOn", "endsOn"].map((field) => String(data.get(field)).trim());
    const found = {
      name: name ? undefined : "Escreva o nome do semestre.",
      startsOn: startsOn ? undefined : "Escolha o primeiro dia.",
      endsOn: !endsOn ? "Escolha o último dia." : endsOn < startsOn ? "O fim não pode ser antes do início." : undefined,
    };
    setErrors(found);
    const invalid = (["name", "startsOn", "endsOn"] as const).find((field) => found[field]);
    if (invalid) {
      form.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    const input = { name, startsOn, endsOn };
    void save(
      () =>
        semester
          ? callApi("PUT", `academic/semesters/${semester.id}`, input)
          : callApi("POST", "academic/semesters", input),
      semester ? "Semestre alterado." : "Semestre criado.",
      close,
    );
  }

  return (
    <form className="form" noValidate onSubmit={handleSubmit}>
      <TextField
        label="Nome"
        hint="Exemplo: 2027.1."
        name="name"
        defaultValue={semester?.name}
        maxLength={40}
        data-autofocus
        error={errors.name}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Primeiro dia"
          name="startsOn"
          type="date"
          min="2000-01-01"
          max="2100-12-31"
          defaultValue={semester?.startsOn}
          error={errors.startsOn}
        />
        <TextField
          label="Último dia"
          name="endsOn"
          type="date"
          min="2000-01-01"
          max="2100-12-31"
          defaultValue={semester?.endsOn}
          error={errors.endsOn}
        />
      </div>
      {error && <FormError>{error}</FormError>}
      <div className="form-actions">
        <SubmitButton isPending={isPending}>Salvar semestre</SubmitButton>
        {semester && (
          <button className="button button-quiet" type="button" onClick={onDelete}>
            Excluir semestre
          </button>
        )}
      </div>
    </form>
  );
}
