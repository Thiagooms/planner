import { formatTime } from "@/lib/date-format";
import type { AcademicDay } from "@/modules/academic/agenda";
import { ASSESSMENT_KINDS, describeRoom, statusLabel } from "@/modules/academic/presentation";
import { CourseCode } from "./course-code";
import { EditStudyButton } from "./study-dialog";
import type { StudyOptions } from "./study-options";

const withoutTime = 24 * 60;

type DayAgendaProps = { day: AcademicDay; studyOptions: StudyOptions };

export function DayAgenda({ day, studyOptions }: DayAgendaProps) {
  const { classes, assessments, studyBlocks, noClass } = day;
  const entries = [
    ...classes.map(({ courseId, course, room, startMinute, endMinute }) => ({
      key: `${courseId}-${startMinute}`,
      course,
      startMinute,
      title: `Aula de ${course.name}`,
      detail: [`Até ${formatTime(endMinute)}`, room && describeRoom(room)].filter(Boolean).join(". "),
      action: null,
    })),
    ...studyBlocks.map((block) => ({
      key: block.id,
      course: block.course,
      startMinute: block.startMinute,
      title: `Estudar ${block.course.name}`,
      detail: [`Até ${formatTime(block.endMinute)}`, block.assessmentTitle && `Para ${block.assessmentTitle}`]
        .filter(Boolean)
        .join(". "),
      action: <EditStudyButton options={studyOptions} block={block} />,
    })),
    ...assessments.map(({ id, course, kind, title, startMinute, status }) => ({
      key: id,
      course,
      startMinute,
      title,
      detail: `${ASSESSMENT_KINDS[kind].label} de ${course.name}. ${statusLabel({ kind, status })}`,
      action: null,
    })),
  ].sort((a, b) => (a.startMinute ?? withoutTime) - (b.startMinute ?? withoutTime));

  return (
    <>
      {noClass && <p className="panel-note">Sem aula{noClass.reason && `: ${noClass.reason}`}.</p>}
      {entries.length > 0 && (
        <ul className="rows">
          {entries.map(({ key, course, startMinute, title, detail, action }) => (
            <li className="row flex-wrap" key={key}>
              <span className="row-time">{startMinute === null ? "" : formatTime(startMinute)}</span>
              <div className="row-main flex basis-32 flex-wrap items-center gap-x-3">
                <div className="grow basis-32 wrap-anywhere">
                  {title}
                  <small>{detail}</small>
                </div>
                {action}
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
