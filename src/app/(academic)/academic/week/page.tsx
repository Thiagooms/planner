import type { Metadata } from "next";
import { ViewTitle } from "@/components/view-title";
import { WeekNav } from "@/components/week-nav";
import { db } from "@/db";
import { isStorableDate, todayInSaoPaulo } from "@/lib/calendar";
import { formatDayTitle, formatWeekTitle } from "@/lib/date-format";
import { getAcademicWeek } from "@/modules/academic/agenda";
import { requireUser } from "@/modules/identity/session";
import { DayAgenda } from "../_components/day-agenda";

export const metadata: Metadata = { title: "Semana" };

const count = (total: number, singular: string, plural: string) => `${total} ${total === 1 ? singular : plural}`;

export default async function AcademicWeekPage({ searchParams }: PageProps<"/academic/week">) {
  const user = await requireUser();
  const { date } = await searchParams;
  const today = todayInSaoPaulo();
  const reference = typeof date === "string" && isStorableDate(date) ? date : today;
  const days = await getAcademicWeek(db, user.id, reference);
  const [monday, sunday] = [days[0].date, days[days.length - 1].date];
  const classes = days.flatMap((day) => day.classes).length;
  const assessments = days.flatMap((day) => day.assessments).length;

  return (
    <div className="view" key={monday}>
      <header className="view-header">
        <div>
          <ViewTitle>{formatWeekTitle(monday, sunday)}</ViewTitle>
          <p>
            {count(classes, "aula", "aulas")} e {count(assessments, "avaliação", "avaliações")}.
          </p>
        </div>
        <WeekNav path="/academic/week" monday={monday} isCurrentWeek={monday <= today && today <= sunday} />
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
            <DayAgenda day={day} />
          </section>
        ))}
      </div>
    </div>
  );
}
