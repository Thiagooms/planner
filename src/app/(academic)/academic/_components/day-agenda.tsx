import { formatTime } from "@/lib/date-format";
import type { AcademicDay } from "@/modules/academic/agenda";
import { ASSESSMENT_KINDS, describeRoom, statusLabel } from "@/modules/academic/presentation";
import { CourseCode } from "./course-code";

const withoutTime = 24 * 60;

export function DayAgenda({ day: { classes, assessments, noClass } }: { day: AcademicDay }) {
  const entries = [
    ...classes.map(({ courseId, course, room, startMinute, endMinute }) => ({
      key: `${courseId}-${startMinute}`,
      course,
      startMinute,
      title: `Aula de ${course.name}`,
      detail: [`Até ${formatTime(endMinute)}`, room && describeRoom(room)].filter(Boolean).join(". "),
    })),
    ...assessments.map(({ id, course, kind, title, startMinute, status }) => ({
      key: id,
      course,
      startMinute,
      title,
      detail: `${ASSESSMENT_KINDS[kind].label} de ${course.name}. ${statusLabel({ kind, status })}`,
    })),
  ].sort((a, b) => (a.startMinute ?? withoutTime) - (b.startMinute ?? withoutTime));

  return (
    <>
      {noClass && <p className="panel-note">Sem aula{noClass.reason && `: ${noClass.reason}`}.</p>}
      {entries.length > 0 && (
        <ul className="rows">
          {entries.map(({ key, course, startMinute, title, detail }) => (
            <li className="row" key={key}>
              <span className="row-time">{startMinute === null ? "" : formatTime(startMinute)}</span>
              <div className="row-main wrap-anywhere">
                {title}
                <small>{detail}</small>
              </div>
              <CourseCode course={course} />
            </li>
          ))}
        </ul>
      )}
      {entries.length === 0 && !noClass && <p className="panel-note">Nada marcado.</p>}
    </>
  );
}
