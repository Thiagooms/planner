"use client";

import { useEffect, useId, useState } from "react";
import { FormError, TextField } from "@/components/form";
import { ApiError, callApi, errorMessage } from "@/lib/api-client";
import type { Participant } from "@/modules/professional/occurrences";

type Student = Participant & { originClass: string | null; englishLevel: string | null };

const normalize = (text: string) => text.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");

function labelStudents(students: Student[]) {
  const countByName = new Map<string, number>();
  for (const { fullName } of students) countByName.set(fullName, (countByName.get(fullName) ?? 0) + 1);
  return students.map((student) => {
    const detail = student.originClass ?? student.englishLevel ?? student.id.slice(0, 4);
    const isRepeated = (countByName.get(student.fullName) ?? 0) > 1;
    return { ...student, label: isRepeated ? `${student.fullName} (${detail})` : student.fullName };
  });
}

export function useStudentEntries(initial: Participant[]) {
  const [entries, setEntries] = useState(initial.length > 0 ? initial.map(({ fullName }) => fullName) : [""]);
  const [students, setStudents] = useState<Student[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    callApi<Student[]>("GET", "professional/students")
      .then((loaded) => {
        setStudents(loaded);
        const labels = new Map(labelStudents(loaded).map(({ id, label }) => [id, label]));
        if (initial.length > 0) setEntries(initial.map(({ id, fullName }) => labels.get(id) ?? fullName));
      })
      .catch((error) => setLoadError(errorMessage(error)));
  }, [initial]);

  const options = labelStudents(students ?? []);
  const find = (entry: string) => options.find(({ label }) => normalize(label) === normalize(entry));

  async function resolveIds() {
    if (!students) throw new ApiError("students", loadError ?? "Aguarde a lista de alunos carregar.");
    const ids: string[] = [];
    const known = [...students];
    for (const entry of entries.filter((text) => text.trim())) {
      const existing = find(entry) ?? known.find(({ fullName }) => normalize(fullName) === normalize(entry));
      const student = existing ?? (await callApi<Student>("POST", "professional/students", { fullName: entry }));
      if (!existing) {
        known.push(student);
        setStudents([...known]);
      }
      ids.push(student.id);
    }
    return ids;
  }

  return { entries, setEntries, options, isLoaded: students !== null, loadError, find, resolveIds };
}

type StudentFieldsProps = { state: ReturnType<typeof useStudentEntries>; error?: string; autoFocus?: boolean };

export function StudentFields({ state, error, autoFocus }: StudentFieldsProps) {
  const listId = useId();
  const { entries, setEntries, options, isLoaded, loadError, find } = state;
  const update = (index: number, text: string) =>
    setEntries(entries.map((entry, position) => (position === index ? text : entry)));

  return (
    <div className="grid gap-3">
      {entries.map((entry, index) => (
        <div className="grid gap-1" key={index}>
          <TextField
            label={entries.length === 1 ? "Aluno" : `Aluno ${index + 1}`}
            list={listId}
            value={entry}
            maxLength={120}
            data-autofocus={autoFocus && index === 0 ? "" : undefined}
            onChange={(event) => update(index, event.target.value)}
            hint={isLoaded && entry.trim() && !find(entry) ? "Será cadastrado como novo aluno." : undefined}
            error={index === 0 ? error : undefined}
          />
          {entries.length > 1 && (
            <button
              className="button button-quiet button-compact justify-self-start"
              type="button"
              onClick={() => setEntries(entries.filter((_, position) => position !== index))}
            >
              Remover aluno {index + 1}
            </button>
          )}
        </div>
      ))}
      <button
        className="button button-quiet button-compact justify-self-start"
        type="button"
        onClick={() => setEntries([...entries, ""])}
      >
        Adicionar outro aluno
      </button>
      <datalist id={listId}>
        {options.map(({ id, label }) => (
          <option key={id} value={label} />
        ))}
      </datalist>
      {loadError && <FormError>{loadError}</FormError>}
    </div>
  );
}
