"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { FormError, SelectInput, SubmitButton, TextField } from "@/components/form";
import { useSave } from "@/components/use-save";
import { focusViewTitle } from "@/components/view-title";
import { callApi } from "@/lib/api-client";

export type EditedTopic = { studentId: string; id: string; title: string; position: number; total: number };

export function TopicDialog({ topic, onClose }: { topic: EditedTopic; onClose: () => void }) {
  const { save, isPending, error } = useSave();
  const [title, setTitle] = useState(topic.title);
  const [position, setPosition] = useState(topic.position);
  const [titleError, setTitleError] = useState<string>();
  const path = `professional/plan-topics/${topic.id}`;

  function handleSubmit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    if (!title.trim()) {
      setTitleError("Escreva o conteúdo.");
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    const changes = position === topic.position ? { title } : { title, position };
    void save(() => callApi("PATCH", path, changes), "Plano alterado.", close);
  }

  function remove(close: () => void) {
    const { studentId, title: savedTitle, position: savedPosition } = topic;
    void save(
      () => callApi("DELETE", path),
      "Conteúdo removido do plano.",
      () => {
        close();
        focusViewTitle();
      },
      () => callApi("PUT", path, { studentId, title: savedTitle, position: savedPosition }),
    );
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
            <SelectInput
              label="Posição na sequência"
              options={Array.from({ length: topic.total }, (_, index) => ({
                value: String(index + 1),
                label: `${index + 1}º de ${topic.total}`,
              }))}
              value={String(position)}
              onChange={(value) => setPosition(Number(value))}
            />
          )}
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending}>Salvar</SubmitButton>
            <button
              className="button button-quiet"
              type="button"
              onClick={() => remove(close)}
            >
              Remover do plano
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
