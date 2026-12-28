import { and, asc, desc, eq, gte, lte, ne } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { withUserLock } from "@/modules/identity/user-lock";
import { noClassPeriods, semesters } from "./schema";

export type SemesterInput = { name: string; startsOn: IsoDate; endsOn: IsoDate };
export type Semester = SemesterInput & { id: string };
export type NoClassPeriodInput = { startsOn: IsoDate; endsOn: IsoDate; reason: string | null };
export type NoClassPeriod = NoClassPeriodInput & { id: string; semesterId: string };

const semesterColumns = {
  id: semesters.id,
  name: semesters.name,
  startsOn: semesters.startsOn,
  endsOn: semesters.endsOn,
};
const periodColumns = {
  id: noClassPeriods.id,
  semesterId: noClassPeriods.semesterId,
  startsOn: noClassPeriods.startsOn,
  endsOn: noClassPeriods.endsOn,
  reason: noClassPeriods.reason,
};

const ownSemester = (userId: string, semesterId: string) =>
  and(eq(semesters.userId, userId), eq(semesters.id, semesterId));
const semesterNotFound = () => new DomainError("not_found", "Semestre não encontrado.");

export function listSemesters(db: Queryable, userId: string): Promise<Semester[]> {
  return db.select(semesterColumns).from(semesters).where(eq(semesters.userId, userId)).orderBy(desc(semesters.startsOn));
}

export async function requireSemester(db: Queryable, userId: string, semesterId: string): Promise<Semester> {
  const [semester] = await db.select(semesterColumns).from(semesters).where(ownSemester(userId, semesterId));
  if (!semester) throw semesterNotFound();
  return semester;
}

export function createSemester(db: Database, userId: string, input: SemesterInput): Promise<Semester> {
  return withUserLock(db, userId, async (tx) => {
    await assertNoOverlap(tx, userId, input);
    const [semester] = await tx
      .insert(semesters)
      .values({ ...input, userId })
      .returning(semesterColumns);
    return semester;
  });
}

export function updateSemester(
  db: Database,
  userId: string,
  semesterId: string,
  input: SemesterInput,
): Promise<Semester> {
  return withUserLock(db, userId, async (tx) => {
    await requireSemester(tx, userId, semesterId);
    await assertNoOverlap(tx, userId, input, semesterId);
    const [semester] = await tx
      .update(semesters)
      .set(input)
      .where(ownSemester(userId, semesterId))
      .returning(semesterColumns);
    return semester;
  });
}

export async function deleteSemester(db: Queryable, userId: string, semesterId: string) {
  const deleted = await db.delete(semesters).where(ownSemester(userId, semesterId)).returning({ id: semesters.id });
  if (deleted.length === 0) throw semesterNotFound();
}

export function listNoClassPeriods(db: Queryable, userId: string, semesterId: string): Promise<NoClassPeriod[]> {
  return db
    .select(periodColumns)
    .from(noClassPeriods)
    .where(and(eq(noClassPeriods.userId, userId), eq(noClassPeriods.semesterId, semesterId)))
    .orderBy(asc(noClassPeriods.startsOn), asc(noClassPeriods.endsOn));
}

export function addNoClassPeriod(
  db: Database,
  userId: string,
  semesterId: string,
  input: NoClassPeriodInput,
): Promise<NoClassPeriod> {
  return withUserLock(db, userId, async (tx) => {
    const { startsOn, endsOn } = await requireSemester(tx, userId, semesterId);
    if (input.startsOn < startsOn || input.endsOn > endsOn) {
      throw new DomainError("outside_semester", "Esses dias ficam fora do semestre.", { startsOn, endsOn });
    }
    const [period] = await tx
      .insert(noClassPeriods)
      .values({ ...input, semesterId, userId })
      .returning(periodColumns);
    return period;
  });
}

export async function deleteNoClassPeriod(db: Queryable, userId: string, periodId: string) {
  const deleted = await db
    .delete(noClassPeriods)
    .where(and(eq(noClassPeriods.userId, userId), eq(noClassPeriods.id, periodId)))
    .returning({ id: noClassPeriods.id });
  if (deleted.length === 0) throw new DomainError("not_found", "Período sem aula não encontrado.");
}

async function assertNoOverlap(tx: Queryable, userId: string, input: SemesterInput, ignoredId?: string) {
  const [overlapping] = await tx
    .select({ name: semesters.name })
    .from(semesters)
    .where(
      and(
        eq(semesters.userId, userId),
        lte(semesters.startsOn, input.endsOn),
        gte(semesters.endsOn, input.startsOn),
        ignoredId ? ne(semesters.id, ignoredId) : undefined,
      ),
    )
    .limit(1);
  if (overlapping) {
    throw new DomainError("semester_overlap", `Essas datas se cruzam com o semestre ${overlapping.name}.`);
  }
}
