import type { Metadata } from "next";
import { NewNoteButton, NoteList } from "@/components/note-list";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { notes } from "@/modules/professional/schema";
import { requireUser } from "@/modules/identity/session";
import { listNotes } from "@/modules/notebook/notes";

export const metadata: Metadata = { title: "Notas livres" };

export default async function NotesPage() {
  const user = await requireUser();

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <ViewTitle>Notas livres</ViewTitle>
          <p>
            Só do módulo Profissional. Evite nomes de alunos: excluir um aluno não apaga o que está escrito aqui.
          </p>
        </div>
        <NewNoteButton module="professional" />
      </header>
      <NoteList module="professional" notes={await listNotes(db, notes, user.id)} />
    </div>
  );
}
