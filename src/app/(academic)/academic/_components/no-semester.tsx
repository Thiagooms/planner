import { EmptyBook } from "./empty-book";
import { SemesterButton } from "./semester-dialog";

export function NoSemester() {
  return (
    <section className="panel message">
      <EmptyBook />
      <p>Cadastre o semestre para depois incluir disciplinas, aulas e avaliações.</p>
      <SemesterButton label="Cadastrar semestre" tone="primary" />
    </section>
  );
}
