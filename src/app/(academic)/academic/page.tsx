import type { Metadata } from "next";
import { ViewTitle } from "@/components/view-title";
import { requireUser } from "@/modules/identity/session";

export const metadata: Metadata = { title: "Hoje" };

export default async function AcademicTodayPage() {
  await requireUser();

  return (
    <div className="view">
      <header className="view-header">
        <ViewTitle>Hoje</ViewTitle>
      </header>
      <section className="panel message">
        <h2 className="display message-title">O módulo Acadêmico ainda não está pronto</h2>
        <p>Disciplinas, avaliações, notas e faltas vão aparecer aqui. Afazeres e notas livres já podem ser usados.</p>
      </section>
    </div>
  );
}
