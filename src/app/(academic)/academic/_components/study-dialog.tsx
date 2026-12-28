"use client";

import { useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { FormError, SelectInput, SubmitButton, TextField } from "@/components/form";
import { useSave } from "@/components/use-save";
import { focusViewTitle } from "@/components/view-title";
import { callApi } from "@/lib/api-client";
import { formatTime, parseTimeValue, toTimeValue } from "@/lib/date-format";
import type { StudyBlock } from "@/modules/academic/study-blocks";
import type { StudyOptions } from "./study-options";

type Suggestion = { date: string; courseId?: string; assessmentId?: string };
type StudyDialogProps = { options: StudyOptions; onClose: () => void } & (
  | { block: StudyBlock; suggestion?: undefined }
  | { block?: undefined; suggestion: Suggestion }
);

const NO_ASSESSMENT = "";

export function ReserveStudyButton({ options, suggestion }: { options: StudyOptions; suggestion: Suggestion }) {
  const [isOpen, setIsOpen] = useState(false);
  if (options.courses.length === 0) return null;
  return (
    <>
      <button className="button button-secondary button-compact" type="button" onClick={() => setIsOpen(true)}>
        Reservar estudo
      </button>
      {isOpen && <StudyDialog options={options} suggestion={suggestion} onClose={() => setIsOpen(false)} />}
    </>
  );
}

export function EditStudyButton({ options, block }: { options: StudyOptions; block: StudyBlock }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        className="button button-quiet button-compact"
        type="button"
        aria-label={`Editar estudo de ${block.course.name}, às ${formatTime(block.startMinute)}`}
        onClick={() => setIsOpen(true)}
      >
        Editar
      </button>
      {isOpen && <StudyDialog options={options} block={block} onClose={() => setIsOpen(false)} />}
    </>
  );
}

const includeSaved = <Option extends { id: string }>(options: Option[], saved: Option | null) =>
  saved && !options.some(({ id }) => id === saved.id) ? [saved, ...options] : options;

function StudyDialog({ options, block, suggestion, onClose }: StudyDialogProps) {
  const { save, isPending, error } = useSave();
  const courses = includeSaved(options.courses, block ? { id: block.courseId, name: block.course.name } : null);
  const savedAssessment =
    block?.assessmentId && block.assessmentTitle
      ? { id: block.assessmentId, title: block.assessmentTitle, courseId: block.courseId }
      : null;
  const suggestedCourse = courses.find(({ id }) => id === suggestion?.courseId) ?? courses[0];
  const [courseId, setCourseId] = useState(block?.courseId ?? suggestedCourse.id);
  const [assessmentId, setAssessmentId] = useState(block?.assessmentId ?? suggestion?.assessmentId ?? NO_ASSESSMENT);
  const [errors, setErrors] = useState<{ date?: string; start?: string; end?: string }>({});
  const assessments = includeSaved(options.assessments, savedAssessment).filter((item) => item.courseId === courseId);

  function handleSubmit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const date = String(data.get("date"));
    const startMinute = parseTimeValue(String(data.get("start")));
    const endMinute = parseTimeValue(String(data.get("end")));
    const isEndEarly = startMinute !== null && endMinute !== null && endMinute <= startMinute;
    const found = {
      date: date ? undefined : "Escolha o dia.",
      start: startMinute === null ? "Informe a hora." : undefined,
      end: endMinute === null ? "Informe a hora." : isEndEarly ? "Use uma hora depois do início." : undefined,
    };
    setErrors(found);
    const invalid = (["date", "start", "end"] as const).find((name) => found[name]);
    if (invalid) {
      form.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    const input = { courseId, assessmentId: assessmentId || null, date, startMinute, endMinute };
    void save(
      () =>
        block
          ? callApi("PATCH", `academic/study-blocks/${block.id}`, input)
          : callApi("POST", "academic/study-blocks", input),
      block ? "Estudo alterado." : "Estudo reservado.",
      close,
    );
  }

  function remove(removed: StudyBlock, close: () => void) {
    const { date, startMinute, endMinute } = removed;
    const copy = { courseId: removed.courseId, assessmentId: removed.assessmentId, date, startMinute, endMinute };
    void save(
      () => callApi("DELETE", `academic/study-blocks/${removed.id}`),
      "Estudo excluído.",
      () => {
        close();
        focusViewTitle();
      },
      () => callApi("POST", "academic/study-blocks", copy),
    );
  }

  return (
    <Dialog title={block ? "Editar estudo" : "Reservar estudo"} onClose={onClose}>
      {(close) => (
        <form className="form" noValidate onSubmit={(event) => handleSubmit(event, close)}>
          <SelectInput
            label="Disciplina"
            options={courses.map(({ id, name }) => ({ value: id, label: name }))}
            value={courseId}
            onChange={(value) => {
              setCourseId(value);
              setAssessmentId(NO_ASSESSMENT);
            }}
          />
          {assessments.length > 0 && (
            <SelectInput
              label="Para qual avaliação?"
              options={[
                { value: NO_ASSESSMENT, label: "Nenhuma em especial" },
                ...assessments.map(({ id, title }) => ({ value: id, label: title })),
              ]}
              value={assessmentId}
              onChange={setAssessmentId}
            />
          )}
          <TextField
            label="Dia"
            name="date"
            type="date"
            min="2000-01-01"
            max="2100-12-31"
            defaultValue={block?.date ?? suggestion?.date}
            error={errors.date}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Das"
              name="start"
              type="time"
              defaultValue={block && toTimeValue(block.startMinute)}
              data-autofocus
              error={errors.start}
            />
            <TextField
              label="Até"
              name="end"
              type="time"
              defaultValue={block && toTimeValue(block.endMinute)}
              error={errors.end}
            />
          </div>
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending}>{block ? "Salvar estudo" : "Reservar"}</SubmitButton>
            {block && (
              <button className="button button-quiet" type="button" onClick={() => remove(block, close)}>
                Excluir estudo
              </button>
            )}
          </div>
        </form>
      )}
    </Dialog>
  );
}
