import { and, asc, eq, gt, gte, lt, lte, ne } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { formatTime } from "@/lib/date-format";
import { DomainError } from "@/lib/domain-error";
import { withUserLock } from "@/modules/identity/user-lock";
import type { CourseLabel } from "./assessments";
import { requireCourse } from "./courses";
import { assessments, courses, studyBlocks } from "./schema";

export type StudyBlockInput = {
  courseId: string;
  assessmentId: string | null;
  date: IsoDate;
  startMinute: number;
  endMinute: number;
};
export type StudyBlock = StudyBlockInput & { id: string; course: CourseLabel; assessmentTitle: string | null };
export type StudyBlockFilter = { from?: IsoDate; to?: IsoDate; assessmentId?: string };

const ownBlock = (userId: string, blockId: string) => and(eq(studyBlocks.userId, userId), eq(studyBlocks.id, blockId));
const blockNotFound = () => new DomainError("not_found", "Bloco de estudo não encontrado.");

export function listStudyBlocks(
  db: Queryable,
  userId: string,
  { from, to, assessmentId }: StudyBlockFilter,
): Promise<StudyBlock[]> {
  return db
    .select({
      id: studyBlocks.id,
      courseId: studyBlocks.courseId,
      assessmentId: studyBlocks.assessmentId,
      date: studyBlocks.date,
      startMinute: studyBlocks.startMinute,
      endMinute: studyBlocks.endMinute,
      course: { name: courses.name, code: courses.code, hue: courses.hue },
      assessmentTitle: assessments.title,
    })
    .from(studyBlocks)
    .innerJoin(courses, eq(courses.id, studyBlocks.courseId))
    .leftJoin(assessments, eq(assessments.id, studyBlocks.assessmentId))
    .where(
      and(
        eq(studyBlocks.userId, userId),
        from ? gte(studyBlocks.date, from) : undefined,
        to ? lte(studyBlocks.date, to) : undefined,
        assessmentId ? eq(studyBlocks.assessmentId, assessmentId) : undefined,
      ),
    )
    .orderBy(asc(studyBlocks.date), asc(studyBlocks.startMinute));
}

export function createStudyBlock(db: Database, userId: string, input: StudyBlockInput): Promise<{ id: string }> {
  return withUserLock(db, userId, async (tx) => {
    await assertCanReserve(tx, userId, input);
    const [block] = await tx
      .insert(studyBlocks)
      .values({ ...input, userId })
      .returning({ id: studyBlocks.id });
    return block;
  });
}

export function updateStudyBlock(
  db: Database,
  userId: string,
  blockId: string,
  changes: Partial<StudyBlockInput>,
): Promise<{ id: string }> {
  return withUserLock(db, userId, async (tx) => {
    const [current] = await tx
      .select({
        courseId: studyBlocks.courseId,
        assessmentId: studyBlocks.assessmentId,
        date: studyBlocks.date,
        startMinute: studyBlocks.startMinute,
        endMinute: studyBlocks.endMinute,
      })
      .from(studyBlocks)
      .where(ownBlock(userId, blockId));
    if (!current) throw blockNotFound();
    const changed = { ...current, ...changes };
    await assertCanReserve(tx, userId, changed, blockId);
    await tx.update(studyBlocks).set(changed).where(ownBlock(userId, blockId));
    return { id: blockId };
  });
}

export async function deleteStudyBlock(db: Queryable, userId: string, blockId: string) {
  const deleted = await db.delete(studyBlocks).where(ownBlock(userId, blockId)).returning({ id: studyBlocks.id });
  if (deleted.length === 0) throw blockNotFound();
}

async function assertCanReserve(tx: Queryable, userId: string, block: StudyBlockInput, ignoredId?: string) {
  const { courseId, assessmentId, date, startMinute, endMinute } = block;
  if (startMinute >= endMinute) throw new DomainError("invalid_time", "O fim precisa ser depois do início.");
  await requireCourse(tx, userId, courseId);
  if (assessmentId) {
    const [assessment] = await tx
      .select({ id: assessments.id })
      .from(assessments)
      .where(
        and(eq(assessments.userId, userId), eq(assessments.id, assessmentId), eq(assessments.courseId, courseId)),
      );
    if (!assessment) throw new DomainError("not_found", "Avaliação não encontrada nessa disciplina.");
  }
  const [taken] = await tx
    .select({ startMinute: studyBlocks.startMinute, endMinute: studyBlocks.endMinute })
    .from(studyBlocks)
    .where(
      and(
        eq(studyBlocks.userId, userId),
        eq(studyBlocks.date, date),
        lt(studyBlocks.startMinute, endMinute),
        gt(studyBlocks.endMinute, startMinute),
        ignoredId ? ne(studyBlocks.id, ignoredId) : undefined,
      ),
    )
    .limit(1);
  if (taken) {
    const period = `das ${formatTime(taken.startMinute)} às ${formatTime(taken.endMinute)}`;
    throw new DomainError("study_overlap", `Já há um bloco de estudo nesse dia, ${period}.`);
  }
}
