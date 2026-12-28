"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { FormError, SubmitButton, TextField } from "@/components/form";
import { UndoNotice } from "@/components/undo-notice";
import { useSubmit } from "@/components/use-submit";
import { callApi } from "@/lib/api-client";
import type { Material } from "@/modules/professional/occurrences";
import { MaterialItem } from "./material-item";

type MaterialsEditorProps = {
  sessionRef: string;
  materials: Material[];
  setMaterials: Dispatch<SetStateAction<Material[]>>;
};

const isWebLink = (url: string) => /^https?:\/\/\S+$/i.test(url);

export function MaterialsEditor({ sessionRef, materials, setMaterials }: MaterialsEditorProps) {
  const router = useRouter();
  const { submit, isPending, error } = useSubmit();
  const [isAdding, setIsAdding] = useState(false);
  const [errors, setErrors] = useState<{ label?: string; url?: string }>({});
  const [removed, setRemoved] = useState<Material | null>(null);
  const title = useRef<HTMLHeadingElement>(null);

  const replace = (changed: Material) =>
    setMaterials((current) => current.map((material) => (material.id === changed.id ? changed : material)));

  const create = async (input: Pick<Material, "label" | "url">) => {
    const material = await callApi<Material>("POST", `professional/sessions/${sessionRef}/materials`, input);
    setMaterials((current) => [...current, material]);
    setRemoved(null);
    return material;
  };

  const remove = async (material: Material) => {
    await callApi("DELETE", `professional/materials/${material.id}`);
    setMaterials((current) => current.filter(({ id }) => id !== material.id));
    setRemoved(material);
    title.current?.focus();
    router.refresh();
  };

  const restore = async ({ label, url, isReady }: Material) => {
    const { id } = await create({ label, url });
    title.current?.focus();
    if (isReady) replace(await callApi<Material>("PATCH", `professional/materials/${id}`, { isReady }));
    router.refresh();
  };

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const label = String(data.get("label")).trim();
    const url = String(data.get("url")).trim();
    const found = {
      label: label ? undefined : "Escreva o que preparar.",
      url: !url || isWebLink(url) ? undefined : "Use um link que comece com http:// ou https://.",
    };
    setErrors(found);
    const invalid = found.label ? "label" : found.url ? "url" : null;
    if (invalid) {
      form.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    void submit(async () => {
      await create({ label, url });
      form.reset();
      form.querySelector("input")?.focus();
      router.refresh();
    });
  }

  return (
    <section aria-labelledby="session-materials-title">
      <h3 className="field-label" id="session-materials-title" ref={title} tabIndex={-1}>
        Materiais
      </h3>
      {materials.length > 0 && (
        <ul>
          {materials.map((material) => (
            <MaterialItem key={material.id} material={material} onChange={replace}>
              <button
                className="button button-quiet button-compact"
                type="button"
                aria-label={`Remover ${material.label}`}
                onClick={() => submit(() => remove(material))}
              >
                Remover
              </button>
            </MaterialItem>
          ))}
        </ul>
      )}
      <UndoNotice
        message={removed && `Material removido: ${removed.label}.`}
        isPending={isPending}
        onUndo={() => removed && submit(() => restore(removed))}
      />
      {isAdding ? (
        <form className="grid gap-3 pt-2" noValidate onSubmit={add}>
          <TextField
            label="O que preparar"
            hint="Exemplo: imprimir duas cópias do texto."
            name="label"
            maxLength={200}
            error={errors.label}
            autoFocus
          />
          <TextField
            label="Link (opcional)"
            name="url"
            type="url"
            inputMode="url"
            maxLength={2000}
            error={errors.url}
          />
          <div className="flex flex-wrap gap-2">
            <SubmitButton isPending={isPending}>Adicionar material</SubmitButton>
            <button className="button button-quiet" type="button" onClick={() => setIsAdding(false)}>
              Fechar
            </button>
          </div>
        </form>
      ) : (
        <button className="button button-quiet button-compact" type="button" onClick={() => setIsAdding(true)}>
          Anotar material
        </button>
      )}
      {error && <FormError>{error}</FormError>}
    </section>
  );
}
