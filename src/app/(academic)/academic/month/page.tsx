import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { MonthGrid, type MonthDay } from "@/components/month-grid";
import { MonthNav } from "@/components/period-nav";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { firstOfMonth, isStorableDate, todayInSaoPaulo } from "@/lib/calendar";
import { count } from "@/lib/count";
import { formatDayTitle, formatMonthTitle } from "@/lib/date-format";
import { getAcademicMonth, type AcademicDay } from "@/modules/academic/agenda";
import type { Assessment } from "@/modules/academic/assessments";
import { ASSESSMENT_KINDS, statusLabel } from "@/modules/academic/presentation";
import type { AcademicTodo } from "@/modules/academic/todos";
import { requireUser } from "@/modules/identity/session";
import { loadCourseOptions } from "../_components/load-course-options";
import type { StudyOptions } from "../_components/study-options";
import { NewTodoButton } from "../_components/todo-dialog";

export const metadata: Metadata = { title: "Mês" };

const openTodosOf = ({ todos }: AcademicDay) => todos.filter(({ isDone }) => !isDone);

function toMonthDay(day: AcademicDay, courses: StudyOptions["courses"]): MonthDay {
  const { date, assessments, noClass } = day;
  const todos = openTodosOf(day);
  return {
    date,
    totals: [
      { value: assessments.length, label: assessments.length === 1 ? "avaliação" : "avaliações" },
      { value: todos.length, label: todos.length === 1 ? "pendência" : "pendências", icon: "todo" },
    ],
    note: noClass ? { icon: "cancel", label: "Sem aula" } : undefined,
    entries: [
      ...assessments.map((assessment) => ({
        key: assessment.id,
        content: <AssessmentEntry assessment={assessment} />,
      })),
      ...todos.map((todo) => ({ key: todo.id, content: <TodoEntry todo={todo} /> })),
    ],
    action: (
      <NewTodoButton
        courses={courses}
        date={date}
        className="month-add"
        label={`Nova pendência em ${formatDayTitle(date)}`}
      >
        <Icon name="plus" />
      </NewTodoButton>
    ),
  };
}

export default async function AcademicMonthPage({ searchParams }: PageProps<"/academic/month">) {
  const user = await requireUser();
  const { date } = await searchParams;
  const today = todayInSaoPaulo();
  const month = firstOfMonth(typeof date === "string" && isStorableDate(date) ? date : today);
  const isCurrentMonth = month === firstOfMonth(today);
  const suggestedDate = isCurrentMonth ? today : month;
  const [days, courses] = await Promise.all([
    getAcademicMonth(db, user.id, month),
    loadCourseOptions(user.id, suggestedDate),
  ]);
  const ofMonth = days.filter((day) => firstOfMonth(day.date) === month);
  const assessments = ofMonth.flatMap((day) => day.assessments).length;
  const openTodos = ofMonth.flatMap(openTodosOf).length;

  return (
    <div className="view" key={month}>
      <header className="view-header">
        <div>
          <ViewTitle>{formatMonthTitle(month)}</ViewTitle>
          <p>
            {count(assessments, "avaliação", "avaliações")} e {count(openTodos, "pendência", "pendências")}. Escolha um
            dia para abrir a semana.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <NewTodoButton courses={courses} date={suggestedDate} />
          <MonthNav path="/academic/month" month={month} isCurrentMonth={isCurrentMonth} />
        </div>
      </header>
      <MonthGrid days={days.map((day) => toMonthDay(day, courses))} month={month} today={today} weekPath="/academic/week" />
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

function TodoEntry({ todo: { course, text } }: { todo: AcademicTodo }) {
  return (
    <span className="month-entry" data-hue={course?.hue}>
      <Icon name="todo" />
      {course && <strong aria-hidden="true">{course.code}</strong>}
      <span className="month-entry-name">
        {text}
        <span className="sr-only">, pendência {course ? `de ${course.name}` : "geral"}</span>
      </span>
    </span>
  );
}
