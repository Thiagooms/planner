"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { callApi, errorMessage } from "@/lib/api-client";
import type { Note } from "@/modules/notebook/notes";
import { Dialog } from "./dialog";
import { FormError, SubmitButton, TextAreaField, TextField } from "./form";
import type { ModuleName } from "./root-document";
import { useToast } from "./toast";
import { useSubmit } from "./use-submit";
import { focusViewTitle } from "./view-title";

type NoteListProps = { module: ModuleName; notes: Note[] };

export function NewNoteButton({ module }: { module: ModuleName }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button className="button button-secondary" type="button" onClick={() => setIsOpen(true)}>
        Nova nota
      </button>
      {isOpen && <NoteDialog module={module} onClose={() => setIsOpen(false)} />}
    </>
  );
}

export function NoteList({ module, notes }: NoteListProps) {
  const [editing, setEditing] = useState<Note | null>(null);

  if (notes.length === 0) {
    return (
      <section className="panel message">
        <p>Nenhuma nota escrita.</p>
      </section>
    );
  }

  return (
    <section className="panel" aria-label="Lista de notas">
      <ul className="rows">
        {notes.map((note) => (
          <li className="row" key={note.id}>
            <div className="row-main wrap-anywhere">
              <h2 className="field-label">{note.title}</h2>
              {note.body && <p className="line-clamp-4 whitespace-pre-line">{note.body}</p>}
            </div>
            <button
              className="button button-quiet button-compact"
              type="button"
              aria-label={`Abrir a nota ${note.title}`}
              onClick={() => setEditing(note)}
            >
              Abrir
            </button>
          </li>
        ))}
      </ul>
      {editing && <NoteDialog module={module} note={editing} onClose={() => setEditing(null)} />}
    </section>
  );
}

function NoteDialog({ module, note, onClose }: { module: ModuleName; note?: Note; onClose: () => void }) {
  const router = useRouter();
  const notify = useToast();
  const { submit, isPending, error } = useSubmit();
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [titleError, setTitleError] = useState<string>();
  const isChanged = title !== (note?.title ?? "") || body !== (note?.body ?? "");

  function handleSubmit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    if (!title.trim()) {
      setTitleError("Escreva um título.");
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    void submit(async () => {
      if (note) await callApi("PATCH", `${module}/notes/${note.id}`, { title, body });
      else await callApi("POST", `${module}/notes`, { title, body });
      close();
      router.refresh();
      notify("Nota salva.");
    });
  }

  async function remove({ id, ...content }: Note, close: () => void) {
    await callApi("DELETE", `${module}/notes/${id}`);
    close();
    focusViewTitle();
    router.refresh();
    notify("Nota excluída.", () => {
      callApi("POST", `${module}/notes`, content)
        .then(() => router.refresh())
        .catch((failure) => notify(errorMessage(failure)));
    });
  }

  return (
    <Dialog title={note ? "Nota" : "Nova nota"} onClose={onClose} ignoresBackdrop={isChanged}>
      {(close) => (
        <form className="form" noValidate onSubmit={(event) => handleSubmit(event, close)}>
          <TextField
            label="Título"
            value={title}
            maxLength={120}
            data-autofocus
            error={title.trim() ? undefined : titleError}
            onChange={(event) => setTitle(event.target.value)}
          />
          <TextAreaField
            label="Texto"
            rows={10}
            value={body}
            maxLength={20_000}
            onChange={(event) => setBody(event.target.value)}
          />
          {error && <FormError>{error}</FormError>}
          <div className="form-actions">
            <SubmitButton isPending={isPending}>Salvar nota</SubmitButton>
            {note && (
              <button className="button button-quiet" type="button" onClick={() => submit(() => remove(note, close))}>
                Excluir nota
              </button>
            )}
          </div>
        </form>
      )}
    </Dialog>
  );
}
