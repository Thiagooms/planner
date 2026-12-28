import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { withUserLock } from "@/modules/identity/user-lock";
import { requireCourse, type CourseHue } from "./courses";
import { assessments, courses, studyBlocks } from "./schema";

export type AssessmentInput = {
  courseId: string;
  kind: (typeof assessments.$inferSelect)["kind"];
  title: string;
  date: IsoDate;
  startMinute: number | null;
  weight: number | null;
  status: (typeof assessments.$inferSelect)["status"];
  grade: number | null;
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
      grade: assessments.grade,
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
    .values({ ...withGradeStatus(input), userId })
    .returning({ id: assessments.id });
  return assessment;
}

export function updateAssessment(
  db: Database,
  userId: string,
  assessmentId: string,
  changes: Partial<AssessmentInput>,
): Promise<{ id: string }> {
  return withUserLock(db, userId, async (tx) => {
    if (changes.courseId) await requireCourse(tx, userId, changes.courseId);
    const [current] = await tx
      .select({ grade: assessments.grade })
      .from(assessments)
      .where(ownAssessment(userId, assessmentId));
    if (!current) throw assessmentNotFound();
    if (changes.status === "pending" && changes.grade === undefined && current.grade !== null) {
      throw new DomainError("assessment_graded", "Esta avaliação tem nota. Apague a nota antes de reabrir.");
    }
    await tx.update(assessments).set(withGradeStatus(changes)).where(ownAssessment(userId, assessmentId));
    return { id: assessmentId };
  });
}

export function deleteAssessment(
  db: Database,
  userId: string,
  assessmentId: string,
): Promise<{ studyBlockIds: string[] }> {
  return withUserLock(db, userId, async (tx) => {
    const unlinked = await tx
      .update(studyBlocks)
      .set({ assessmentId: null })
      .where(and(eq(studyBlocks.userId, userId), eq(studyBlocks.assessmentId, assessmentId)))
      .returning({ id: studyBlocks.id });
    const deleted = await tx
      .delete(assessments)
      .where(ownAssessment(userId, assessmentId))
      .returning({ id: assessments.id });
    if (deleted.length === 0) throw assessmentNotFound();
    return { studyBlockIds: unlinked.map(({ id }) => id) };
  });
}

const withGradeStatus = <Changes extends Partial<AssessmentInput>>(changes: Changes): Changes =>
  typeof changes.grade === "number" ? { ...changes, status: "completed" } : changes;
