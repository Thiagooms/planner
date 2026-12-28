import { and, asc, eq, inArray, ne } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import { DomainError } from "@/lib/domain-error";
import { withUserLock } from "@/modules/identity/user-lock";
import { classSchedules, courses } from "./schema";
import { requireSemester } from "./semesters";

export type ClassTime = { weekday: number; startMinute: number; endMinute: number };
export type CourseHue = (typeof courses.$inferSelect)["hue"];
export type CourseInput = {
  name: string;
  code: string;
  professor: string | null;
  room: string | null;
  hue: CourseHue;
  absenceLimit: number | null;
  schedules: ClassTime[];
};
export type Course = CourseInput & { id: string; semesterId: string };

const ownCourse = (userId: string, courseId: string) => and(eq(courses.userId, userId), eq(courses.id, courseId));
const courseNotFound = () => new DomainError("not_found", "Disciplina não encontrada.");

export async function listCourses(db: Queryable, userId: string, semesterIds: string[]): Promise<Course[]> {
  const rows = await db
    .select({
      id: courses.id,
      semesterId: courses.semesterId,
      name: courses.name,
      code: courses.code,
      professor: courses.professor,
      room: courses.room,
      hue: courses.hue,
      absenceLimit: courses.absenceLimit,
    })
    .from(courses)
    .where(and(eq(courses.userId, userId), inArray(courses.semesterId, semesterIds)))
    .orderBy(asc(courses.name), asc(courses.id));
  const schedules = await db
    .select({
      courseId: classSchedules.courseId,
      weekday: classSchedules.weekday,
      startMinute: classSchedules.startMinute,
      endMinute: classSchedules.endMinute,
    })
    .from(classSchedules)
    .where(and(eq(classSchedules.userId, userId), inArray(classSchedules.courseId, rows.map(({ id }) => id))))
    .orderBy(asc(classSchedules.weekday), asc(classSchedules.startMinute));
  return rows.map((course) => ({
    ...course,
    schedules: schedules
      .filter(({ courseId }) => courseId === course.id)
      .map(({ weekday, startMinute, endMinute }) => ({ weekday, startMinute, endMinute })),
  }));
}

export function createCourse(
  db: Database,
  userId: string,
  semesterId: string,
  { schedules, ...course }: CourseInput,
): Promise<{ id: string }> {
  return withUserLock(db, userId, async (tx) => {
    await requireSemester(tx, userId, semesterId);
    await assertCodeIsFree(tx, userId, semesterId, course.code);
    const [{ id }] = await tx
      .insert(courses)
      .values({ ...course, semesterId, userId })
      .returning({ id: courses.id });
    await saveSchedules(tx, userId, id, schedules);
    return { id };
  });
}

export function updateCourse(
  db: Database,
  userId: string,
  courseId: string,
  { schedules, ...course }: CourseInput,
): Promise<{ id: string }> {
  return withUserLock(db, userId, async (tx) => {
    const { semesterId } = await requireCourse(tx, userId, courseId);
    await assertCodeIsFree(tx, userId, semesterId, course.code, courseId);
    await tx.update(courses).set(course).where(ownCourse(userId, courseId));
    await tx
      .delete(classSchedules)
      .where(and(eq(classSchedules.userId, userId), eq(classSchedules.courseId, courseId)));
    await saveSchedules(tx, userId, courseId, schedules);
    return { id: courseId };
  });
}

export async function deleteCourse(db: Queryable, userId: string, courseId: string) {
  const deleted = await db.delete(courses).where(ownCourse(userId, courseId)).returning({ id: courses.id });
  if (deleted.length === 0) throw courseNotFound();
}

export async function requireCourse(db: Queryable, userId: string, courseId: string) {
  const [course] = await db
    .select({ id: courses.id, semesterId: courses.semesterId })
    .from(courses)
    .where(ownCourse(userId, courseId));
  if (!course) throw courseNotFound();
  return course;
}

async function saveSchedules(tx: Queryable, userId: string, courseId: string, schedules: ClassTime[]) {
  if (schedules.length === 0) return;
  await tx.insert(classSchedules).values(schedules.map((schedule) => ({ ...schedule, courseId, userId })));
}

async function assertCodeIsFree(tx: Queryable, userId: string, semesterId: string, code: string, ignoredId?: string) {
  const [taken] = await tx
    .select({ name: courses.name })
    .from(courses)
    .where(
      and(
        eq(courses.userId, userId),
        eq(courses.semesterId, semesterId),
        eq(courses.code, code),
        ignoredId ? ne(courses.id, ignoredId) : undefined,
      ),
    );
  if (taken) throw new DomainError("code_taken", `A sigla ${code} já é de ${taken.name}. Escolha outra.`);
}
