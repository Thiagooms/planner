import type { Metadata } from "next";
import Link from "next/link";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { clockInSaoPaulo, daysBetween } from "@/lib/calendar";
import { formatDayTitle } from "@/lib/date-format";
import { greetingAt } from "@/lib/day-period";
import { getAcademicDay } from "@/modules/academic/agenda";
import { listAssessments, type Assessment } from "@/modules/academic/assessments";
import { countdownLabel } from "@/modules/academic/presentation";
import { listSemesters } from "@/modules/academic/semesters";
import { listStudyBlocks } from "@/modules/academic/study-blocks";
import { requireUser } from "@/modules/identity/session";
import { CourseCode } from "./_components/course-code";
import { DayAgenda } from "./_components/day-agenda";
import { loadStudyOptions } from "./_components/load-study-options";
import { NextAssessment } from "./_components/next-assessment";
import { NoSemester } from "./_components/no-semester";
import { ReserveStudyButton } from "./_components/study-dialog";

export const metadata: Metadata = { title: "Hoje" };

const SHOWN_ASSESSMENTS = 5;

function describeNext(next: Assessment | undefined, today: string) {
  if (!next) return "Nenhuma avaliação marcada.";
  const name = `${next.title}, de ${next.course.name}`;
  const days = daysBetween(today, next.date);
  return days > 1 ? `Faltam ${days} dias para ${name}.` : `${countdownLabel(next.date, today)} tem ${name}.`;
}

export default async function AcademicTodayPage() {
  const user = await requireUser();
  const { date: today, hour } = clockInSaoPaulo();
  const [semesters, day, upcoming] = await Promise.all([
    listSemesters(db, user.id),
    getAcademicDay(db, user.id, today),
    listAssessments(db, user.id, { from: today, status: "pending" }),
  ]);
  const [next, ...following] = upcoming;
  const [studyOptions, studyBlocks] = await Promise.all([
    loadStudyOptions(user.id, semesters, today),
    next ? listStudyBlocks(db, user.id, { assessmentId: next.id }) : [],
  ]);

  const agenda = (
    <section className="panel" aria-labelledby="agenda-title">
      <div className="panel-header">
        <h2 className="display panel-title" id="agenda-title">
          Agenda de hoje
        </h2>
        <ReserveStudyButton
          options={studyOptions}
          suggestion={{ date: today, courseId: next?.courseId, assessmentId: next?.id }}
        />
      </div>
      <DayAgenda day={day} studyOptions={studyOptions} />
    </section>
  );

  return (
    <div className="view">
      <header className="greeting">
        <ViewTitle className="greeting-title">{greetingAt(hour)}</ViewTitle>
        <p className="greeting-text">
          {formatDayTitle(today)}. {semesters.length > 0 && describeNext(next, today)}
        </p>
      </header>
      {semesters.length === 0 ? (
        <>
          <NoSemester />
          {day.todos.length > 0 && agenda}
        </>
      ) : (
        <>
          <div className={next ? "columns columns-even" : undefined}>
            {next && <NextAssessment assessment={next} studyBlocks={studyBlocks} today={today} />}
            {agenda}
          </div>
          {following.length > 0 && (
            <section className="panel" aria-labelledby="upcoming-title">
              <div className="panel-header">
                <h2 className="display panel-title" id="upcoming-title">
                  Avaliações seguintes
                </h2>
                <Link className="button button-quiet button-compact" href="/academic/assessments">
                  Ver avaliações
                </Link>
              </div>
              <ul className="rows">
                {following.slice(0, SHOWN_ASSESSMENTS).map(({ id, course, title, date }) => (
                  <li className="row" key={id}>
                    <CourseCode course={course} />
                    <div className="row-main wrap-anywhere">
                      {title}
                      <small>{formatDayTitle(date)}</small>
                    </div>
                    <span className="row-end">{countdownLabel(date, today)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
