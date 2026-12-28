import type { Metadata } from "next";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { formatFullDate } from "@/lib/date-format";
import { listAbsences } from "@/modules/academic/absences";
import { listAssessments } from "@/modules/academic/assessments";
import { listCourses } from "@/modules/academic/courses";
import { listNoClassPeriods } from "@/modules/academic/semesters";
import { requireUser } from "@/modules/identity/session";
import { CourseCard } from "../_components/course-card";
import { CourseButton } from "../_components/course-dialog";
import { EmptyBook } from "../_components/empty-book";
import { loadSemester } from "../_components/load-semester";
import { NoClassPanel } from "../_components/no-class-panel";
import { NoSemester } from "../_components/no-semester";
import { SemesterButton } from "../_components/semester-dialog";
import { SemesterNav } from "../_components/semester-nav";

export const metadata: Metadata = { title: "Disciplinas" };

export default async function CoursesPage({ searchParams }: PageProps<"/academic/courses">) {
  const user = await requireUser();
  const { today, semesters, semester } = await loadSemester(user.id, (await searchParams).semester);

  if (!semester) {
    return (
      <div className="view">
        <header className="view-header">
          <ViewTitle>Disciplinas</ViewTitle>
        </header>
        <NoSemester />
      </div>
    );
  }

  const [courses, periods, assessments, absences] = await Promise.all([
    listCourses(db, user.id, [semester.id]),
    listNoClassPeriods(db, user.id, semester.id),
    listAssessments(db, user.id, { semesterId: semester.id }),
    listAbsences(db, user.id, semester.id),
  ]);

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <ViewTitle>Disciplinas</ViewTitle>
          <p>
            Semestre {semester.name}, de {formatFullDate(semester.startsOn)} a {formatFullDate(semester.endsOn)}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CourseButton semesterId={semester.id} courses={courses} />
          <SemesterButton label="Editar semestre" semester={semester} />
          <SemesterButton label="Novo semestre" />
        </div>
      </header>
      <SemesterNav path="/academic/courses" semesters={semesters} selectedId={semester.id} />
      {courses.length > 0 ? (
        <div className="course-grid">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              courses={courses}
              assessments={assessments.filter(({ courseId }) => courseId === course.id)}
              absences={absences.filter(({ courseId }) => courseId === course.id)}
              semester={semester}
              today={today}
            />
          ))}
        </div>
      ) : (
        <section className="panel message">
          <EmptyBook />
          <p>Nenhuma disciplina neste semestre. Use “Nova disciplina” para incluir a primeira.</p>
        </section>
      )}
      <NoClassPanel key={semester.id} semester={semester} periods={periods} />
    </div>
  );
}
