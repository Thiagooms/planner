import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { MonthGrid, type MonthDay } from "@/components/month-grid";
import { MonthNav } from "@/components/period-nav";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { firstOfMonth, isStorableDate, todayInSaoPaulo } from "@/lib/calendar";
import { count } from "@/lib/count";
import { formatMonthTitle } from "@/lib/date-format";
import { getAcademicMonth, type AcademicDay } from "@/modules/academic/agenda";
import type { Assessment } from "@/modules/academic/assessments";
import { ASSESSMENT_KINDS, statusLabel } from "@/modules/academic/presentation";
import { requireUser } from "@/modules/identity/session";

export const metadata: Metadata = { title: "Mês" };

const toMonthDay = ({ date, assessments, noClass }: AcademicDay): MonthDay => ({
  date,
  total: { value: assessments.length, label: assessments.length === 1 ? "avaliação" : "avaliações" },
  note: noClass ? { icon: "cancel", label: "Sem aula" } : undefined,
  entries: assessments.map((assessment) => ({
    key: assessment.id,
    content: <AssessmentEntry assessment={assessment} />,
  })),
});

export default async function AcademicMonthPage({ searchParams }: PageProps<"/academic/month">) {
  const user = await requireUser();
  const { date } = await searchParams;
  const today = todayInSaoPaulo();
  const month = firstOfMonth(typeof date === "string" && isStorableDate(date) ? date : today);
  const days = await getAcademicMonth(db, user.id, month);
  const total = days.filter((day) => firstOfMonth(day.date) === month).flatMap((day) => day.assessments).length;

  return (
    <div className="view" key={month}>
      <header className="view-header">
        <div>
          <ViewTitle>{formatMonthTitle(month)}</ViewTitle>
          <p>{count(total, "avaliação", "avaliações")}. Escolha um dia para abrir a semana.</p>
        </div>
        <MonthNav path="/academic/month" month={month} isCurrentMonth={month === firstOfMonth(today)} />
      </header>
      <MonthGrid days={days.map(toMonthDay)} month={month} today={today} weekPath="/academic/week" />
    </div>
  );
}

function AssessmentEntry({ assessment }: { assessment: Assessment }) {
  const { course, kind, title, status } = assessment;
  return (
    <span className="month-entry" data-hue={course.hue}>
      <strong aria-hidden="true">{course.code}</strong>
      <span className="month-entry-name">
        {title}
        <span className="sr-only">
          , {ASSESSMENT_KINDS[kind].label} de {course.name}, {statusLabel({ kind, status }).toLowerCase()}
        </span>
      </span>
      {status === "completed" && <Icon name="check" />}
    </span>
  );
}
