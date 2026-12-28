import type { Metadata } from "next";
import Link from "next/link";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { requireUser } from "@/modules/identity/session";
import { describeStudent } from "@/modules/professional/presentation";
import { listStudents } from "@/modules/professional/students";
import { StudentButton } from "../_components/student-dialog";

export const metadata: Metadata = { title: "Alunos" };

export default async function StudentsPage() {
  const user = await requireUser();
  const students = await listStudents(db, user.id);

  return (
    <div className="view">
      <header className="view-header">
        <ViewTitle>Alunos</ViewTitle>
        <StudentButton label="Novo aluno" />
      </header>
      <section className="panel" aria-label="Lista de alunos">
        {students.length > 0 ? (
          <ul className="rows">
            {students.map((student) => (
              <li className="row" key={student.id}>
                <div className="row-main">
                  <Link className="inline-flex min-h-11 items-center underline" href={`/professional/students/${student.id}`}>
                    {student.fullName}
                  </Link>
                  <small>{describeStudent(student)}</small>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="message">
            <p>Nenhum aluno cadastrado. O cadastro também acontece ao marcar uma monitoria.</p>
          </div>
        )}
      </section>
    </div>
  );
}
