import type { Metadata } from "next";
import { NewNoteButton, NoteList } from "@/components/note-list";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { notes } from "@/modules/academic/schema";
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
          <p>Só do módulo Acadêmico.</p>
        </div>
        <NewNoteButton module="academic" />
      </header>
      <NoteList module="academic" notes={await listNotes(db, notes, user.id)} />
    </div>
  );
}
