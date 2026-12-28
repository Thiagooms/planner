"use client";

import { useRef, useState, type FormEvent } from "react";
import { Dialog } from "@/components/dialog";
import { FormError, SubmitButton, TextField } from "@/components/form";
import { UndoNotice } from "@/components/undo-notice";
import { useSave } from "@/components/use-save";
import { callApi } from "@/lib/api-client";
import { formatDayTitle } from "@/lib/date-format";
import type { Absence } from "@/modules/academic/absences";
import type { Course } from "@/modules/academic/courses";
import type { Semester } from "@/modules/academic/semesters";
import { AbsenceSummary } from "./absence-summary";

type AbsenceButtonProps = { course: Course; absences: Absence[]; semester: Semester; today: string };

const MAX_CLASSES = 10;
const describeCount = (count: number) => `${count} ${count === 1 ? "aula" : "aulas"}`;

export function AbsenceButton({ course, absences, semester, today }: AbsenceButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  if (semester.startsOn > today) return null;

  return (
    <>
      <button
        className="button button-secondary button-compact"
        type="button"
        aria-label={`Faltas em ${course.name}`}
        onClick={() => setIsOpen(true)}
      >
        Faltas
      </button>
      {isOpen && (
        <Dialog title={`Faltas em ${course.name}`} onClose={() => setIsOpen(false)}>
          {() => <AbsencePanel course={course} absences={absences} semester={semester} today={today} />}
        </Dialog>
      )}
    </>
  );
}

function AbsencePanel({ course, absences, semester, today }: AbsenceButtonProps) {
  const { save, isPending, error } = useSave();
  const [errors, setErrors] = useState<{ date?: string; classCount?: string }>({});
  const [removed, setRemoved] = useState<Absence | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const lastDay = today < semester.endsOn ? today : semester.endsOn;
  const used = absences.reduce((total, { classCount }) => total + classCount, 0);
  const focusDate = () => form.current?.querySelector<HTMLInputElement>('[name="date"]')?.focus();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = String(data.get("date"));
    const classCount = Number(data.get("classCount"));
    const isCountValid = Number.isInteger(classCount) && classCount >= 1 && classCount <= MAX_CLASSES;
    const found = {
      date: date ? undefined : "Escolha o dia.",
      classCount: isCountValid ? undefined : `Use um número inteiro de 1 a ${MAX_CLASSES}.`,
    };
    setErrors(found);
    const invalid = (["date", "classCount"] as const).find((field) => found[field]);
    if (invalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    void add({ date, classCount }, "Falta registrada.");
  }

  const add = ({ date, classCount }: Pick<Absence, "date" | "classCount">, message: string) =>
    save(
      () => callApi("POST", `academic/courses/${course.id}/absences`, { date, classCount }),
      message,
      () => {
        setRemoved(null);
        focusDate();
      },
    );

  const remove = (absence: Absence) =>
    save(
      () => callApi("DELETE", `academic/absences/${absence.id}`),
      "Falta removida.",
      () => {
        setRemoved(absence);
        focusDate();
      },
    );

  return (
    <div className="grid gap-4" data-hue={course.hue}>
      <AbsenceSummary used={used} limit={course.absenceLimit} />
      <form className="form" noValidate onSubmit={handleSubmit} ref={form}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Dia"
            name="date"
            type="date"
            min={semester.startsOn}
            max={lastDay}
            defaultValue={lastDay}
            data-autofocus
            error={errors.date}
          />
          <TextField
            label="Quantas aulas"
            name="classCount"
            inputMode="numeric"
            maxLength={2}
            defaultValue="1"
            error={errors.classCount}
          />
        </div>
        {error && <FormError>{error}</FormError>}
        <div className="form-actions">
          <SubmitButton isPending={isPending}>Registrar falta</SubmitButton>
        </div>
      </form>
      <UndoNotice
        message={removed && `Falta removida: ${formatDayTitle(removed.date)}.`}
        isPending={isPending}
        onUndo={() => removed && add(removed, "Falta devolvida.")}
      />
      {absences.length > 0 && (
        <ul className="rows" aria-label="Faltas registradas">
          {absences.map((absence) => (
            <li className="row" key={absence.id}>
              <div className="row-main">
                {formatDayTitle(absence.date)}
                <small>{describeCount(absence.classCount)}</small>
              </div>
              <button
                className="button button-quiet button-compact"
                type="button"
                aria-label={`Remover falta de ${formatDayTitle(absence.date)}`}
                onClick={() => remove(absence)}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
