import type { Metadata } from "next";
import Link from "next/link";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { listAssessments } from "@/modules/academic/assessments";
import { listCourses } from "@/modules/academic/courses";
import { requireUser } from "@/modules/identity/session";
import { NewAssessmentButton } from "../_components/assessment-dialog";
import { AssessmentList } from "../_components/assessment-list";
import { EmptyBook } from "../_components/empty-book";
import { loadSemester } from "../_components/load-semester";
import { NoSemester } from "../_components/no-semester";
import { SemesterNav } from "../_components/semester-nav";

export const metadata: Metadata = { title: "Avaliações" };

export default async function AssessmentsPage({ searchParams }: PageProps<"/academic/assessments">) {
  const user = await requireUser();
  const { today, semesters, semester } = await loadSemester(user.id, (await searchParams).semester);

  if (!semester) {
    return (
      <div className="view">
        <header className="view-header">
          <ViewTitle>Avaliações</ViewTitle>
        </header>
        <NoSemester />
      </div>
    );
  }

  const [courses, assessments] = await Promise.all([
    listCourses(db, user.id, [semester.id]),
    listAssessments(db, user.id, { semesterId: semester.id }),
  ]);
  const options = courses.map(({ id, name }) => ({ id, name }));

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <ViewTitle>Avaliações</ViewTitle>
          <p>Provas e trabalhos do semestre {semester.name}.</p>
        </div>
        {courses.length > 0 && <NewAssessmentButton courses={options} />}
      </header>
      <SemesterNav path="/academic/assessments" semesters={semesters} selectedId={semester.id} />
      {assessments.length > 0 ? (
        <AssessmentList assessments={assessments} courses={options} today={today} />
      ) : (
        <section className="panel message">
          <EmptyBook />
          {courses.length > 0 ? (
            <p>Nenhuma avaliação neste semestre.</p>
          ) : (
            <>
              <p>Inclua uma disciplina antes de marcar provas e trabalhos.</p>
              <Link className="button button-primary" href="/academic/courses">
                Ir para Disciplinas
              </Link>
            </>
          )}
        </section>
      )}
    </div>
  );
}
