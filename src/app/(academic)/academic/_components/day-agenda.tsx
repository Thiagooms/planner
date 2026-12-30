import { Fragment, type ReactNode } from "react";
import { formatTime } from "@/lib/date-format";
import type { AcademicDay } from "@/modules/academic/agenda";
import type { CourseLabel } from "@/modules/academic/assessments";
import { ASSESSMENT_KINDS, describeRoom, describeTodo, statusLabel } from "@/modules/academic/presentation";
import { CourseCode } from "./course-code";
import { EditStudyButton } from "./study-dialog";
import type { StudyOptions } from "./study-options";
import { TodoItem } from "./todo-item";

const withoutTime = 24 * 60;

type DayAgendaProps = { day: AcademicDay; studyOptions: StudyOptions };

export function DayAgenda({ day, studyOptions }: DayAgendaProps) {
  const { classes, assessments, studyBlocks, todos, noClass } = day;
  const entries = [
    ...classes.map(({ courseId, course, room, startMinute, endMinute }) => ({
      key: `${courseId}-${startMinute}`,
      startMinute,
      row: (
        <AgendaRow
          course={course}
          startMinute={startMinute}
          title={`Aula de ${course.name}`}
          detail={[`Até ${formatTime(endMinute)}`, room && describeRoom(room)].filter(Boolean).join(". ")}
        />
      ),
    })),
    ...studyBlocks.map((block) => ({
      key: block.id,
      startMinute: block.startMinute,
      row: (
        <AgendaRow
          course={block.course}
          startMinute={block.startMinute}
          title={`Estudar ${block.course.name}`}
          detail={[`Até ${formatTime(block.endMinute)}`, block.assessmentTitle && `Para ${block.assessmentTitle}`]
            .filter(Boolean)
            .join(". ")}
          action={<EditStudyButton options={studyOptions} block={block} />}
        />
      ),
    })),
    ...assessments.map(({ id, course, kind, title, startMinute, status }) => ({
      key: id,
      startMinute,
      row: (
        <AgendaRow
          course={course}
          startMinute={startMinute}
          title={title}
          detail={`${ASSESSMENT_KINDS[kind].label} de ${course.name}. ${statusLabel({ kind, status })}`}
        />
      ),
    })),
    ...todos.map((todo) => ({
      key: todo.id,
      startMinute: todo.startMinute,
      row: (
        <TodoItem
          todo={todo}
          courses={studyOptions.courses}
          detail={describeTodo(todo, { withStart: false })}
          lead={<RowTime startMinute={todo.startMinute} />}
        />
      ),
    })),
  ].sort((a, b) => (a.startMinute ?? withoutTime) - (b.startMinute ?? withoutTime));

  return (
    <>
      {noClass && <p className="panel-note">Sem aula{noClass.reason && `: ${noClass.reason}`}.</p>}
      {entries.length > 0 && (
        <ul className="rows">
          {entries.map(({ key, row }) => (
            <Fragment key={key}>{row}</Fragment>
          ))}
        </ul>
      )}
      {entries.length === 0 && !noClass && <p className="panel-note">Nada marcado.</p>}
    </>
  );
}

const RowTime = ({ startMinute }: { startMinute: number | null }) => (
  <span className="row-time">{startMinute === null ? "" : formatTime(startMinute)}</span>
);

type AgendaRowProps = {
  course: CourseLabel;
  startMinute: number | null;
  title: string;
  detail: string;
  action?: ReactNode;
};

function AgendaRow({ course, startMinute, title, detail, action }: AgendaRowProps) {
  return (
    <li className="row flex-wrap">
      <RowTime startMinute={startMinute} />
      <div className="row-main flex basis-32 flex-wrap items-center gap-x-3">
        <div className="grow basis-32 wrap-anywhere">
          {title}
          <small>{detail}</small>
        </div>
        {action}
      </div>
      <CourseCode course={course} />
    </li>
  );
}
