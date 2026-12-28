import { formatShortDate } from "@/lib/date-format";
import type { Absence } from "@/modules/academic/absences";
import type { Assessment } from "@/modules/academic/assessments";
import type { Course } from "@/modules/academic/courses";
import { describeRoom, describeSchedule } from "@/modules/academic/presentation";
import type { Semester } from "@/modules/academic/semesters";
import { AbsenceButton } from "./absence-dialog";
import { AbsenceSummary } from "./absence-summary";
import { AverageSummary } from "./average-summary";
import { CourseButton } from "./course-dialog";

type CourseCardProps = {
  course: Course;
  courses: Course[];
  assessments: Assessment[];
  absences: Absence[];
  semester: Semester;
  today: string;
};

export function CourseCard({ course, courses, assessments, absences, semester, today }: CourseCardProps) {
  const { name, code, hue, professor, room, schedules, semesterId } = course;
  const next = assessments.find(({ status, date }) => status === "pending" && date >= today);
  const used = absences.reduce((total, { classCount }) => total + classCount, 0);
  const details = [professor, room && describeRoom(room)].filter(Boolean).join(". ");

  return (
    <article className="course" data-hue={hue}>
      <div className="course-spine" aria-hidden="true">
        {code}
      </div>
      <div className="course-body">
        <div>
          <h2 className="display course-name wrap-anywhere">
            {name}
            <span className="sr-only">, sigla {code}</span>
          </h2>
          {details && <p className="course-meta wrap-anywhere">{details}</p>}
        </div>
        <div>
          <p className="stat-label">Aulas</p>
          {schedules.length > 0 ? (
            <ul className="stat-note">
              {schedules.map((schedule) => (
                <li key={`${schedule.weekday}-${schedule.startMinute}`}>{describeSchedule(schedule)}</li>
              ))}
            </ul>
          ) : (
            <p className="stat-note">Sem horário cadastrado</p>
          )}
        </div>
        <div>
          <p className="stat-label">Próxima avaliação</p>
          <p className="stat-note wrap-anywhere">
            {next ? `${next.title}, ${formatShortDate(next.date)}` : "Nenhuma marcada"}
          </p>
        </div>
        <AverageSummary assessments={assessments} />
        <AbsenceSummary used={used} limit={course.absenceLimit} />
        <div className="flex flex-wrap gap-2">
          <AbsenceButton course={course} absences={absences} semester={semester} today={today} />
          <CourseButton semesterId={semesterId} courses={courses} course={course} />
        </div>
      </div>
    </article>
  );
}
