import type { Metadata } from "next";
import { ViewTitle } from "@/components/view-title";
import { WeekNav } from "@/components/period-nav";
import { db } from "@/db";
import { isStorableDate, todayInSaoPaulo } from "@/lib/calendar";
import { formatDayTitle, formatWeekTitle } from "@/lib/date-format";
import { getAcademicWeek } from "@/modules/academic/agenda";
import { count } from "@/lib/count";
import { listSemesters } from "@/modules/academic/semesters";
import { requireUser } from "@/modules/identity/session";
import { DayAgenda } from "../_components/day-agenda";
import { loadStudyOptions } from "../_components/load-study-options";
import { ReserveStudyButton } from "../_components/study-dialog";
import { NewTodoButton } from "../_components/todo-dialog";

export const metadata: Metadata = { title: "Semana" };

export default async function AcademicWeekPage({ searchParams }: PageProps<"/academic/week">) {
  const user = await requireUser();
  const { date } = await searchParams;
  const today = todayInSaoPaulo();
  const reference = typeof date === "string" && isStorableDate(date) ? date : today;
  const [days, semesters] = await Promise.all([getAcademicWeek(db, user.id, reference), listSemesters(db, user.id)]);
  const studyOptions = await loadStudyOptions(user.id, semesters, reference);
  const [monday, sunday] = [days[0].date, days[days.length - 1].date];
  const classes = days.flatMap((day) => day.classes).length;
  const assessments = days.flatMap((day) => day.assessments).length;
  const studyBlocks = days.flatMap((day) => day.studyBlocks).length;
  const openTodos = days.flatMap((day) => day.todos).filter(({ isDone }) => !isDone).length;
  const isCurrentWeek = monday <= today && today <= sunday;
  const suggestedDate = isCurrentWeek ? today : monday;

  return (
    <div className="view" key={monday}>
      <header className="view-header">
        <div>
          <ViewTitle>{formatWeekTitle(monday, sunday)}</ViewTitle>
          <p>
            {count(classes, "aula", "aulas")}, {count(assessments, "avaliação", "avaliações")},{" "}
            {count(studyBlocks, "bloco de estudo", "blocos de estudo")} e{" "}
            {count(openTodos, "pendência", "pendências")}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReserveStudyButton options={studyOptions} suggestion={{ date: suggestedDate }} />
          <NewTodoButton courses={studyOptions.courses} date={suggestedDate} />
          <WeekNav path="/academic/week" monday={monday} isCurrentWeek={isCurrentWeek} />
        </div>
      </header>
      <div className="course-grid">
        {days.map((day) => (
          <section className="panel" key={day.date} aria-labelledby={`day-${day.date}`}>
            <div className="panel-header">
              <h2 className="display panel-title" id={`day-${day.date}`}>
                {formatDayTitle(day.date)}
              </h2>
              {day.date === today && <span className="tag">Hoje</span>}
            </div>
            <DayAgenda day={day} studyOptions={studyOptions} />
          </section>
        ))}
      </div>
    </div>
  );
}
