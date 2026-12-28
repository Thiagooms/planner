"use client";

import { useRef, useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { FormError, TextAreaField, TextField } from "@/components/form";
import { buildExerciseRequest } from "@/modules/professional/exercise-request";

type ExerciseRequestProps = { fullName: string; level: string | null; topic: string | null };

const MAX_EXERCISES = 30;

export function ExerciseRequestButton(props: ExerciseRequestProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button className="button button-secondary" type="button" onClick={() => setIsOpen(true)}>
        Pedido para IA
      </button>
      {isOpen && <ExerciseRequestDialog {...props} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function ExerciseRequestDialog({ fullName, level, topic, onClose }: ExerciseRequestProps & { onClose: () => void }) {
  const [fields, setFields] = useState({ level: level ?? "", topic: topic ?? "", difficulties: "", count: "10" });
  const [errors, setErrors] = useState<{ topic?: string; count?: string }>({});
  const [copyResult, setCopyResult] = useState<"copied" | "failed" | null>(null);
  const preview = useRef<HTMLDivElement>(null);

  const change = (field: keyof typeof fields) => (event: { target: { value: string } }) => {
    setFields({ ...fields, [field]: event.target.value });
    setErrors({});
    setCopyResult(null);
  };

  const count = Number(fields.count);
  const request = buildExerciseRequest({ ...fields, topic: fields.topic || "(escreva o conteúdo)", count }, fullName);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const isCountValid = Number.isInteger(count) && count >= 1 && count <= MAX_EXERCISES;
    const found = {
      topic: fields.topic.trim() ? undefined : "Escreva o conteúdo.",
      count: isCountValid ? undefined : `Use um número inteiro de 1 a ${MAX_EXERCISES}.`,
    };
    setErrors(found);
    const invalid = found.topic ? "topic" : found.count ? "count" : null;
    if (invalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    try {
      await navigator.clipboard.writeText(request);
      setCopyResult("copied");
    } catch {
      setCopyResult("failed");
      preview.current?.querySelector("textarea")?.select();
    }
  }

  return (
    <Dialog title="Pedido para IA" onClose={onClose}>
      {(close) => (
        <form className="form" noValidate onSubmit={handleSubmit}>
          <p className="panel-note">
            Monte o texto, copie e cole na IA que você usa. O nome deste aluno é retirado do pedido. Não escreva nomes de
            outras pessoas.
          </p>
          <TextField
            label="Conteúdo"
            name="topic"
            value={fields.topic}
            maxLength={200}
            data-autofocus
            error={errors.topic}
            onChange={change("topic")}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Nível (opcional)"
              name="level"
              value={fields.level}
              maxLength={40}
              onChange={change("level")}
            />
            <TextField
              label="Quantos exercícios"
              name="count"
              inputMode="numeric"
              maxLength={2}
              value={fields.count}
              error={errors.count}
              onChange={change("count")}
            />
          </div>
          <TextAreaField
            label="Dificuldades (opcional)"
            hint="Exemplo: confunde did e was nas perguntas."
            name="difficulties"
            value={fields.difficulties}
            maxLength={1000}
            onChange={change("difficulties")}
          />
          <div ref={preview}>
            <TextAreaField label="Texto do pedido" rows={8} readOnly value={request} />
          </div>
          {copyResult === "failed" && (
            <FormError>O navegador não deixou copiar. O texto está selecionado: use Ctrl+C.</FormError>
          )}
          <p className="panel-note" role="status">
            {copyResult === "copied" && "Pedido copiado."}
          </p>
          <div className="form-actions">
            <button className="button button-primary" type="submit">
              Copiar pedido
            </button>
            <button className="button button-quiet" type="button" onClick={close}>
              Fechar
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
