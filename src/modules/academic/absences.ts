import { and, desc, eq } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { withUserLock } from "@/modules/identity/user-lock";
import { requireCourse } from "./courses";
import { absences, courses } from "./schema";
import { requireSemester } from "./semesters";

export type AbsenceInput = { date: IsoDate; classCount: number };
export type Absence = AbsenceInput & { id: string; courseId: string };

const absenceColumns = {
  id: absences.id,
  courseId: absences.courseId,
  date: absences.date,
  classCount: absences.classCount,
};

export function listAbsences(db: Queryable, userId: string, semesterId: string): Promise<Absence[]> {
  return db
    .select(absenceColumns)
    .from(absences)
    .innerJoin(courses, eq(courses.id, absences.courseId))
    .where(and(eq(absences.userId, userId), eq(courses.semesterId, semesterId)))
    .orderBy(desc(absences.date));
}

export function addAbsence(
  db: Database,
  userId: string,
  courseId: string,
  input: AbsenceInput,
  today: IsoDate,
): Promise<Absence> {
  return withUserLock(db, userId, async (tx) => {
    const { semesterId } = await requireCourse(tx, userId, courseId);
    const { startsOn, endsOn } = await requireSemester(tx, userId, semesterId);
    if (input.date > today) throw new DomainError("absence_in_future", "Só dá para registrar falta de hoje ou do passado.");
    if (input.date < startsOn || input.date > endsOn) {
      throw new DomainError("outside_semester", "Esse dia fica fora do semestre.", { startsOn, endsOn });
    }
    const [absence] = await tx
      .insert(absences)
      .values({ ...input, courseId, userId })
      .onConflictDoNothing({ target: [absences.courseId, absences.date] })
      .returning(absenceColumns);
    if (!absence) {
      throw new DomainError("absence_exists", "Já há falta nesse dia. Remova a anterior para mudar a quantidade.");
    }
    return absence;
  });
}

export async function deleteAbsence(db: Queryable, userId: string, absenceId: string) {
  const deleted = await db
    .delete(absences)
    .where(and(eq(absences.userId, userId), eq(absences.id, absenceId)))
    .returning({ id: absences.id });
  if (deleted.length === 0) throw new DomainError("not_found", "Falta não encontrada.");
}
