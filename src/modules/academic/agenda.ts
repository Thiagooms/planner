import { and, asc, eq, gte, lte } from "drizzle-orm";
import type { Database } from "@/db/client";
import { monthGridOf, weekdayOf, weekOf, type IsoDate } from "@/lib/calendar";
import { listAssessments, type Assessment, type CourseLabel } from "./assessments";
import { listCourses, type Course } from "./courses";
import { noClassPeriods, semesters } from "./schema";
import { listStudyBlocks, type StudyBlock } from "./study-blocks";
import { listTodos, type AcademicTodo } from "./todos";

export type ClassMeeting = {
  courseId: string;
  course: CourseLabel;
  room: string | null;
  startMinute: number;
  endMinute: number;
};
export type AcademicDay = {
  date: IsoDate;
  noClass: { reason: string | null } | null;
  classes: ClassMeeting[];
  assessments: Assessment[];
  studyBlocks: StudyBlock[];
  todos: AcademicTodo[];
};

export async function getAcademicDay(db: Database, userId: string, date: IsoDate) {
  const [day] = await getDays(db, userId, [date]);
  return day;
}

export const getAcademicWeek = (db: Database, userId: string, date: IsoDate) => getDays(db, userId, weekOf(date));

export const getAcademicMonth = (db: Database, userId: string, date: IsoDate) => getDays(db, userId, monthGridOf(date));

function getDays(db: Database, userId: string, dates: IsoDate[]): Promise<AcademicDay[]> {
  const [from, to] = [dates[0], dates[dates.length - 1]];
  return db.transaction(
    async (tx) => {
      const terms = await tx
        .select({ id: semesters.id, startsOn: semesters.startsOn, endsOn: semesters.endsOn })
        .from(semesters)
        .where(and(eq(semesters.userId, userId), lte(semesters.startsOn, to), gte(semesters.endsOn, from)));
      const periods = await tx
        .select({
          semesterId: noClassPeriods.semesterId,
          startsOn: noClassPeriods.startsOn,
          endsOn: noClassPeriods.endsOn,
          reason: noClassPeriods.reason,
        })
        .from(noClassPeriods)
        .where(and(eq(noClassPeriods.userId, userId), lte(noClassPeriods.startsOn, to), gte(noClassPeriods.endsOn, from)))
        .orderBy(asc(noClassPeriods.startsOn));
      const courses = await listCourses(tx, userId, terms.map(({ id }) => id));
      const assessments = await listAssessments(tx, userId, { from, to });
      const studyBlocks = await listStudyBlocks(tx, userId, { from, to });
      const todos = await listTodos(tx, userId, { from, to });

      return dates.map((date) => {
        const covers = ({ startsOn, endsOn }: { startsOn: IsoDate; endsOn: IsoDate }) =>
          startsOn <= date && date <= endsOn;
        const term = terms.find(covers);
        const period = periods.find((candidate) => candidate.semesterId === term?.id && covers(candidate));
        const attended = term && !period ? courses.filter(({ semesterId }) => semesterId === term.id) : [];
        return {
          date,
          noClass: period ? { reason: period.reason } : null,
          classes: classesOn(attended, weekdayOf(date)),
          assessments: assessments.filter((assessment) => assessment.date === date),
          studyBlocks: studyBlocks.filter((block) => block.date === date),
          todos: todos.filter((todo) => todo.dueOn === date),
        };
      });
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

const classesOn = (courses: Course[], weekday: number): ClassMeeting[] =>
  courses
    .flatMap(({ id, name, code, hue, room, schedules }) =>
      schedules
        .filter((schedule) => schedule.weekday === weekday)
        .map(({ startMinute, endMinute }) => ({
          courseId: id,
          course: { name, code, hue },
          room,
          startMinute,
          endMinute,
        })),
    )
    .sort((a, b) => a.startMinute - b.startMinute);
