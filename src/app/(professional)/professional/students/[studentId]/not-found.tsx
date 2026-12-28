import Link from "next/link";

export default function StudentNotFound() {
  return (
    <section className="panel message">
      <h1 className="display message-title">Aluno não encontrado</h1>
      <p>O cadastro pode ter sido excluído.</p>
      <Link className="button button-secondary" href="/professional/students">
        Ver alunos
      </Link>
    </section>
  );
}
