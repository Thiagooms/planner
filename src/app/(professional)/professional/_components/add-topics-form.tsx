"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormError, SubmitButton, TextAreaField } from "@/components/form";
import { useToast } from "@/components/toast";
import { useSubmit } from "@/components/use-submit";
import { callApi } from "@/lib/api-client";

const MAX_TITLE_LENGTH = 120;
const MAX_TITLES = 60;

function findProblem(titles: string[]) {
  if (titles.length === 0) return "Escreva pelo menos um conteúdo.";
  if (titles.length > MAX_TITLES) return `Adicione até ${MAX_TITLES} conteúdos por vez.`;
  const long = titles.findIndex((title) => title.length > MAX_TITLE_LENGTH);
  return long < 0 ? undefined : `O conteúdo ${long + 1} passa de ${MAX_TITLE_LENGTH} letras.`;
}

export function AddTopicsForm({ studentId }: { studentId: string }) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string>();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const titles = text.split("\n").map((line) => line.trim()).filter(Boolean);
    const found = findProblem(titles);
    setProblem(found);
    if (found) {
      event.currentTarget.querySelector("textarea")?.focus();
      return;
    }
    void submit(async () => {
      await callApi("POST", `professional/students/${studentId}/plan/topics`, { titles });
      setText("");
      router.refresh();
      notify(titles.length === 1 ? "Conteúdo adicionado ao plano." : `${titles.length} conteúdos adicionados ao plano.`);
    });
  }

  return (
    <form className="form pt-4" noValidate onSubmit={handleSubmit}>
      <TextAreaField
        label="Adicionar conteúdos"
        hint="Um por linha, na ordem em que serão trabalhados."
        value={text}
        error={problem}
        onChange={(event) => {
          setText(event.target.value);
          setProblem(undefined);
        }}
      />
      {error && <FormError>{error}</FormError>}
      <div>
        <SubmitButton isPending={isPending}>Adicionar ao plano</SubmitButton>
      </div>
    </form>
  );
}
