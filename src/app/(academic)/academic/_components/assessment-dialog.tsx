"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { ChoiceGroup, FormError, SelectInput, SubmitButton, TextField } from "@/components/form";
import { useSave } from "@/components/use-save";
import { focusViewTitle } from "@/components/view-title";
import { callApi } from "@/lib/api-client";
import { parseTimeValue, toTimeValue } from "@/lib/date-format";
import type { Assessment, AssessmentInput } from "@/modules/academic/assessments";
import { ASSESSMENT_KINDS, formatGrade, parseGrade } from "@/modules/academic/presentation";

export type CourseOption = { id: string; name: string };
type AssessmentDialogProps = { courses: CourseOption[]; assessment?: Assessment; onClose: () => void };

const KIND_OPTIONS = (["exam", "assignment"] as const).map((value) => ({
  value,
  label: ASSESSMENT_KINDS[value].label,
}));

export function NewAssessmentButton({ courses }: { courses: CourseOption[] }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button className="button button-secondary" type="button" onClick={() => setIsOpen(true)}>
        Nova avaliação
      </button>
      {isOpen && <AssessmentDialog courses={courses} onClose={() => setIsOpen(false)} />}
    </>
  );
}

export function AssessmentDialog({ courses, assessment, onClose }: AssessmentDialogProps) {
  const { save, isPending, error } = useSave();
  const [kind, setKind] = useState<AssessmentInput["kind"]>(assessment?.kind ?? "exam");
  const [courseId, setCourseId] = useState(assessment?.courseId ?? courses[0].id);
  const [errors, setErrors] = useState<{ title?: string; date?: string; weight?: string; grade?: string }>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (name: string) => String(data.get(name)).trim();
    const weight = read("weight") ? Number(read("weight")) : null;
    const isWeightValid = weight === null || (Number.isInteger(weight) && weight >= 1 && weight <= 100);
    const grade = read("grade") ? parseGrade(read("grade")) : null;
    const found = {
      title: read("title") ? undefined : "Escreva o nome da avaliação.",
      date: read("date") ? undefined : "Escolha a data.",
      weight: isWeightValid ? undefined : "Use um número inteiro de 1 a 100.",
      grade: read("grade") && grade === null ? "Use uma nota de 0 a 10, com até duas casas." : undefined,
    };
    setErrors(found);
    const invalid = (["title", "date", "weight", "grade"] as const).find((name) => found[name]);
    if (invalid) {
      form.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    const input = {
      kind,
      courseId,
      weight,
      grade,
      title: read("title"),
      date: read("date"),
      startMinute: parseTimeValue(read("time")),
    };
    void save(
      () =>
        assessment
          ? callApi("PATCH", `academic/assessments/${assessment.id}`, input)
          : callApi("POST", "academic/assessments", input),
      assessment ? "Avaliação alterada." : "Avaliação adicionada.",
      close,
    );
  }

  function remove({ id, title, date, startMinute, weight, status, grade, ...rest }: Assessment, close: () => void) {
    const copy = { title, date, startMinute, weight, status, grade, kind: rest.kind, courseId: rest.courseId };
    let studyBlockIds: string[] = [];
    void save(
      async () => {
        ({ studyBlockIds } = await callApi<{ studyBlockIds: string[] }>("DELETE", `academic/assessments/${id}`));
      },
      "Avaliação excluída.",
      () => {
        close();
        focusViewTitle();
      },
      async () => {
        const { id: assessmentId } = await callApi<{ id: string }>("POST", "academic/assessments", copy);
        await Promise.all(
          studyBlockIds.map((blockId) => callApi("PATCH", `academic/study-blocks/${blockId}`, { assessmentId })),
        );
      },
    );
  }

  return (
    <Dialog title={assessment ? "Editar avaliação" : "Nova avaliação"} onClose={onClose}>
      {(close) => (
        <form className="form" noValidate onSubmit={(event) => handleSubmit(event, close)}>
          <ChoiceGroup legend="Tipo" options={KIND_OPTIONS} value={kind} onChange={setKind} even />
          <TextField
            label="Nome"
            hint="Exemplo: Prova 1."
            name="title"
            defaultValue={assessment?.title}
            maxLength={120}
            data-autofocus
            error={errors.title}
          />
          <SelectInput
            label="Disciplina"
            options={courses.map(({ id, name }) => ({ value: id, label: name }))}
            value={courseId}
            onChange={setCourseId}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Data"
              name="date"
              type="date"
              min="2000-01-01"
              max="2100-12-31"
              defaultValue={assessment?.date}
              error={errors.date}
            />
            <TextField
              label="Hora (opcional)"
              name="time"
              type="time"
              defaultValue={
                assessment && assessment.startMinute !== null ? toTimeValue(assessment.startMinute) : undefined
              }
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Peso em % (opcional)"
              name="weight"
              inputMode="numeric"
              maxLength={3}
              defaultValue={assessment?.weight ?? undefined}
              error={errors.weight}
            />
            <TextField
              label="Nota (opcional)"
              hint="De 0 a 10. Com nota, a avaliação fica concluída."
              name="grade"
              inputMode="decimal"
              maxLength={5}
              defaultValue={assessment && assessment.grade !== null ? formatGrade(assessment.grade) : undefined}
              error={errors.grade}
            />
          </div>
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending}>Salvar avaliação</SubmitButton>
            {assessment && (
              <button className="button button-quiet" type="button" onClick={() => remove(assessment, close)}>
                Excluir avaliação
              </button>
            )}
          </div>
        </form>
      )}
    </Dialog>
  );
}
