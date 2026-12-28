"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { FormError, SubmitButton } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { callApi } from "@/lib/api-client";

export function DeleteStudentButton({ studentId, fullName }: { studentId: string; fullName: string }) {
  const router = useRouter();
  const notify = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const { submit, isPending, error } = useSubmit();

  const remove = async () => {
    await callApi("DELETE", `professional/students/${studentId}`);
    router.replace("/professional/students");
    router.refresh();
    notify("Aluno excluído.");
  };

  return (
    <>
      <button className="button button-quiet" type="button" onClick={() => setIsOpen(true)}>
        Excluir aluno
      </button>
      {isOpen && (
        <Dialog title="Excluir aluno" onClose={() => setIsOpen(false)}>
          {(close) => (
            <form
              className="form"
              onSubmit={(event) => {
                event.preventDefault();
                void submit(remove);
              }}
            >
              <p>
                O cadastro, o histórico, o plano e as monitorias de {fullName} serão apagados. Monitorias com outros alunos
                continuam. Isso não pode ser desfeito.
              </p>
              {error && <FormError>{error}</FormError>}
              <div className="form-actions">
                <SubmitButton isPending={isPending} pendingLabel="Excluindo" tone="danger">
                  Excluir aluno
                </SubmitButton>
                <button className="button button-quiet" type="button" onClick={close}>
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
