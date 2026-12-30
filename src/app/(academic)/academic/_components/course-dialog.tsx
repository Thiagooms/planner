"use client";

import { useRef, useState, type FormEvent } from "react";
import { DeleteConfirmation } from "@/components/delete-confirmation";
import { Dialog } from "@/components/dialog";
import { ChoiceGroup, FormError, SubmitButton, TextField } from "@/components/form";
import { useSave } from "@/components/use-save";
import { callApi } from "@/lib/api-client";
import { parseTimeValue } from "@/lib/date-format";
import { hasOverlap } from "@/modules/academic/class-times";
import type { ClassTime, Course, CourseHue } from "@/modules/academic/courses";
import { HUES, suggestCode, suggestHue } from "@/modules/academic/presentation";
import { CourseCode } from "./course-code";
import { ScheduleFields, toScheduleDraft, type ScheduleDraft } from "./schedule-fields";

type CourseButtonProps = { semesterId: string; courses: Course[]; course?: Course };

const HUE_OPTIONS = (Object.keys(HUES) as CourseHue[]).map((value) => ({ value, label: HUES[value] }));

export function CourseButton({ semesterId, courses, course }: CourseButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const onClose = () => {
    setIsOpen(false);
    setIsDeleting(false);
  };
  const title = course ? "Editar disciplina" : "Nova disciplina";

  return (
    <>
      <button
        className={course ? "button button-quiet button-compact" : "button button-secondary"}
        type="button"
        aria-label={course ? `Editar ${course.name}` : undefined}
        onClick={() => setIsOpen(true)}
      >
        {course ? "Editar" : "Nova disciplina"}
      </button>
      {isOpen && (
        <Dialog
          title={isDeleting ? "Excluir disciplina" : title}
          step={isDeleting ? "delete" : "edit"}
          onClose={onClose}
        >
          {(close) =>
            course && isDeleting ? (
              <DeleteConfirmation
                label="Excluir disciplina"
                message={`${course.name}, os horários, as avaliações, as faltas, os blocos de estudo e as pendências dela serão apagados.`}
                doneMessage="Disciplina excluída."
                onConfirm={() => callApi("DELETE", `academic/courses/${course.id}`)}
                close={close}
                back={() => setIsDeleting(false)}
              />
            ) : (
              <CourseForm
                semesterId={semesterId}
                others={courses.filter(({ id }) => id !== course?.id)}
                course={course}
                close={close}
                onDelete={() => setIsDeleting(true)}
              />
            )
          }
        </Dialog>
      )}
    </>
  );
}

function readSchedules(drafts: ScheduleDraft[]): { schedules: ClassTime[]; problem?: { key?: number; message: string } } {
  const schedules: ClassTime[] = [];
  for (const { key, weekday, start, end } of drafts) {
    const [startMinute, endMinute] = [parseTimeValue(start), parseTimeValue(end)];
    if (startMinute === null || endMinute === null) {
      return { schedules, problem: { key, message: "Preencha o início e o fim da aula." } };
    }
    if (startMinute >= endMinute) {
      return { schedules, problem: { key, message: "O fim da aula precisa ser depois do início." } };
    }
    schedules.push({ weekday: Number(weekday), startMinute, endMinute });
    if (hasOverlap(schedules)) {
      return { schedules, problem: { key, message: "Esse horário se cruza com outro desta disciplina." } };
    }
  }
  return { schedules };
}

type CourseErrors = {
  name?: string;
  code?: string;
  absenceLimit?: string;
  schedule?: { key?: number; message: string };
};

type CourseFormProps = {
  semesterId: string;
  others: Course[];
  course?: Course;
  close: () => void;
  onDelete: () => void;
};

function CourseForm({ semesterId, others, course, close, onDelete }: CourseFormProps) {
  const { save, isPending, error } = useSave();
  const [name, setName] = useState(course?.name ?? "");
  const [typedCode, setTypedCode] = useState(course?.code ?? null);
  const [hue, setHue] = useState<CourseHue>(() => course?.hue ?? suggestHue(others.map((other) => other.hue)));
  const [drafts, setDrafts] = useState<ScheduleDraft[]>(() => course?.schedules.map(toScheduleDraft) ?? []);
  const [errors, setErrors] = useState<CourseErrors>({});
  const form = useRef<HTMLFormElement>(null);
  const code = typedCode ?? suggestCode(name, others.map((other) => other.code));

  function findCodeProblem() {
    if (!/^[\p{L}\d]{3}$/u.test(code.trim())) return "Use três letras ou números.";
    const owner = others.find((other) => other.code === code.trim().toUpperCase());
    return owner && `Essa sigla já é de ${owner.name}.`;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const typedLimit = String(data.get("absenceLimit")).trim();
    const absenceLimit = typedLimit ? Number(typedLimit) : null;
    const isLimitValid =
      absenceLimit === null || (Number.isInteger(absenceLimit) && absenceLimit >= 1 && absenceLimit <= 200);
    const { schedules, problem } = readSchedules(drafts);
    const found = {
      name: name.trim() ? undefined : "Escreva o nome da disciplina.",
      code: findCodeProblem(),
      absenceLimit: isLimitValid ? undefined : "Use um número inteiro de 1 a 200.",
      schedule: problem,
    };
    setErrors(found);
    const invalid =
      (["name", "code", "absenceLimit"] as const).find((field) => found[field]) ??
      (problem ? `start-${problem.key}` : null);
    if (invalid) {
      form.current?.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    const input = { name, code, hue, absenceLimit, schedules, professor: data.get("professor"), room: data.get("room") };
    void save(
      () =>
        course
          ? callApi("PUT", `academic/courses/${course.id}`, input)
          : callApi("POST", `academic/semesters/${semesterId}/courses`, input),
      course ? "Disciplina alterada." : "Disciplina adicionada.",
      close,
    );
  }

  return (
    <form className="form" noValidate onSubmit={handleSubmit} ref={form}>
      <TextField
        label="Nome"
        name="name"
        value={name}
        maxLength={120}
        data-autofocus
        error={errors.name}
        onChange={(event) => setName(event.target.value)}
      />
      <TextField
        label="Sigla"
        hint="Três letras que identificam a disciplina nas listas, junto com a cor."
        name="code"
        value={code}
        maxLength={3}
        error={errors.code}
        onChange={(event) => setTypedCode(event.target.value.toUpperCase())}
      />
      <ChoiceGroup legend="Cor" options={HUE_OPTIONS} value={hue} onChange={setHue} />
      {code && (
        <p className="flex items-center gap-2" aria-hidden="true">
          <CourseCode course={{ name, code, hue }} />
          <span className="field-hint">Assim ela aparece nas listas.</span>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Quem dá a aula (opcional)"
          name="professor"
          defaultValue={course?.professor ?? ""}
          maxLength={120}
        />
        <TextField label="Sala (opcional)" name="room" defaultValue={course?.room ?? ""} maxLength={60} />
      </div>
      <TextField
        label="Limite de faltas (opcional)"
        hint="Quantas aulas dá para faltar no semestre."
        name="absenceLimit"
        inputMode="numeric"
        maxLength={3}
        defaultValue={course?.absenceLimit ?? ""}
        error={errors.absenceLimit}
      />
      <ScheduleFields drafts={drafts} onChange={setDrafts} problem={errors.schedule} />
      {error && <FormError>{error}</FormError>}
      <div className="form-actions">
        <SubmitButton isPending={isPending}>Salvar disciplina</SubmitButton>
        {course && (
          <button className="button button-quiet" type="button" onClick={onDelete}>
            Excluir disciplina
          </button>
        )}
      </div>
    </form>
  );
}
