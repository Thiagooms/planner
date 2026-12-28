import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import type { Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { requireCourse, type CourseHue } from "./courses";
import { assessments, courses } from "./schema";

export type AssessmentInput = {
  courseId: string;
  kind: (typeof assessments.$inferSelect)["kind"];
  title: string;
  date: IsoDate;
  startMinute: number | null;
  weight: number | null;
  status: (typeof assessments.$inferSelect)["status"];
};
export type CourseLabel = { name: string; code: string; hue: CourseHue };
export type Assessment = AssessmentInput & { id: string; course: CourseLabel };
export type AssessmentFilter = {
  semesterId?: string;
  from?: IsoDate;
  to?: IsoDate;
  status?: AssessmentInput["status"];
};

const ownAssessment = (userId: string, assessmentId: string) =>
  and(eq(assessments.userId, userId), eq(assessments.id, assessmentId));
const assessmentNotFound = () => new DomainError("not_found", "Avaliação não encontrada.");

export function listAssessments(
  db: Queryable,
  userId: string,
  { semesterId, from, to, status }: AssessmentFilter,
): Promise<Assessment[]> {
  return db
    .select({
      id: assessments.id,
      courseId: assessments.courseId,
      kind: assessments.kind,
      title: assessments.title,
      date: assessments.date,
      startMinute: assessments.startMinute,
      weight: assessments.weight,
      status: assessments.status,
      course: { name: courses.name, code: courses.code, hue: courses.hue },
    })
    .from(assessments)
    .innerJoin(courses, eq(courses.id, assessments.courseId))
    .where(
      and(
        eq(assessments.userId, userId),
        semesterId ? eq(courses.semesterId, semesterId) : undefined,
        from ? gte(assessments.date, from) : undefined,
        to ? lte(assessments.date, to) : undefined,
        status ? eq(assessments.status, status) : undefined,
      ),
    )
    .orderBy(asc(assessments.date), sql`${assessments.startMinute} asc nulls last`, asc(assessments.createdAt));
}

export async function createAssessment(
  db: Queryable,
  userId: string,
  input: AssessmentInput,
): Promise<{ id: string }> {
  await requireCourse(db, userId, input.courseId);
  const [assessment] = await db
    .insert(assessments)
    .values({ ...input, userId })
    .returning({ id: assessments.id });
  return assessment;
}

export async function updateAssessment(
  db: Queryable,
  userId: string,
  assessmentId: string,
  changes: Partial<AssessmentInput>,
): Promise<{ id: string }> {
  if (changes.courseId) await requireCourse(db, userId, changes.courseId);
  const [assessment] = await db
    .update(assessments)
    .set(changes)
    .where(ownAssessment(userId, assessmentId))
    .returning({ id: assessments.id });
  if (!assessment) throw assessmentNotFound();
  return assessment;
}

export async function deleteAssessment(db: Queryable, userId: string, assessmentId: string) {
  const deleted = await db
    .delete(assessments)
    .where(ownAssessment(userId, assessmentId))
    .returning({ id: assessments.id });
  if (deleted.length === 0) throw assessmentNotFound();
}
