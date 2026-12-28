"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { FormError, SubmitButton, TextField } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { focusViewTitle } from "@/components/view-title";
import { callApi } from "@/lib/api-client";

export type EditedTopic = { id: string; title: string; position: number; total: number };

export function TopicDialog({ topic, onClose }: { topic: EditedTopic; onClose: () => void }) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const [title, setTitle] = useState(topic.title);
  const [position, setPosition] = useState(topic.position);
  const [titleError, setTitleError] = useState<string>();
  const path = `professional/plan-topics/${topic.id}`;

  const run = (action: () => Promise<void>, message: string, close: () => void) =>
    submit(async () => {
      await action();
      close();
      router.refresh();
      notify(message);
    });

  function handleSubmit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    if (!title.trim()) {
      setTitleError("Escreva o conteúdo.");
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    const changes = position === topic.position ? { title } : { title, position };
    void run(() => callApi("PATCH", path, changes), "Plano alterado.", close);
  }

  return (
    <Dialog title="Editar conteúdo" onClose={onClose}>
      {(close) => (
        <form className="form" noValidate onSubmit={(event) => handleSubmit(event, close)}>
          <TextField
            label="Conteúdo"
            value={title}
            maxLength={120}
            data-autofocus
            error={title.trim() ? undefined : titleError}
            onChange={(event) => setTitle(event.target.value)}
          />
          {topic.total > 1 && (
            <label className="field">
              <span className="field-label">Posição na sequência</span>
              <select
                className="field-control"
                value={position}
                onChange={(event) => setPosition(Number(event.target.value))}
              >
                {Array.from({ length: topic.total }, (_, index) => (
                  <option key={index} value={index + 1}>
                    {index + 1}º de {topic.total}
                  </option>
                ))}
              </select>
            </label>
          )}
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending}>Salvar</SubmitButton>
            <button
              className="button button-quiet"
              type="button"
              onClick={() =>
                run(() => callApi("DELETE", path), "Conteúdo removido do plano.", () => {
                  close();
                  focusViewTitle();
                })
              }
            >
              Remover do plano
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
