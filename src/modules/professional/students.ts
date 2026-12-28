import { and, asc, eq, inArray, isNotNull, isNull, notExists } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import { DomainError } from "@/lib/domain-error";
import { changeAgenda } from "./agenda-lock";
import {
  seriesParticipants,
  sessionMaterials,
  sessionParticipants,
  sessionRecords,
  students,
  tutoringSeries,
  tutoringSessions,
} from "./schema";

export type StudentInput = { fullName: string; englishLevel?: string | null; originClass?: string | null };

const studentColumns = {
  id: students.id,
  fullName: students.fullName,
  englishLevel: students.englishLevel,
  originClass: students.originClass,
};

const ownStudent = (userId: string, studentId: string) => and(eq(students.id, studentId), eq(students.userId, userId));
const studentNotFound = () => new DomainError("not_found", "Aluno não encontrado.");

export function listStudents(db: Queryable, userId: string) {
  return db.select(studentColumns).from(students).where(eq(students.userId, userId)).orderBy(asc(students.fullName));
}

export async function getStudent(db: Queryable, userId: string, studentId: string) {
  const [student] = await db.select(studentColumns).from(students).where(ownStudent(userId, studentId));
  if (!student) throw studentNotFound();
  return student;
}

export async function createStudent(db: Queryable, userId: string, input: StudentInput) {
  const [student] = await db
    .insert(students)
    .values({ ...input, userId })
    .returning(studentColumns);
  return student;
}

export async function updateStudent(db: Queryable, userId: string, studentId: string, input: Partial<StudentInput>) {
  const [student] = await db.update(students).set(input).where(ownStudent(userId, studentId)).returning(studentColumns);
  if (!student) throw studentNotFound();
  return student;
}

export async function requireStudents(db: Queryable, userId: string, studentIds: string[]) {
  if (studentIds.length === 0) return;
  const found = await db
    .select({ id: students.id })
    .from(students)
    .where(and(eq(students.userId, userId), inArray(students.id, studentIds)));
  if (found.length !== studentIds.length) throw studentNotFound();
}

export function deleteStudent(db: Database, userId: string, studentId: string) {
  return changeAgenda(db, userId, async (tx) => {
    const attendedSessions = await tx
      .select({ id: sessionParticipants.sessionId })
      .from(sessionParticipants)
      .where(and(eq(sessionParticipants.userId, userId), eq(sessionParticipants.studentId, studentId)));
    const attendedSeries = await tx
      .select({ id: seriesParticipants.seriesId })
      .from(seriesParticipants)
      .where(and(eq(seriesParticipants.userId, userId), eq(seriesParticipants.studentId, studentId)));

    const deleted = await tx.delete(students).where(ownStudent(userId, studentId)).returning({ id: students.id });
    if (deleted.length === 0) throw studentNotFound();

    await removeSeriesWithoutParticipants(tx, attendedSeries.map(({ id }) => id));
    await removeSessionsWithoutParticipants(tx, attendedSessions.map(({ id }) => id));
  });
}

async function removeSeriesWithoutParticipants(tx: Queryable, seriesIds: string[]) {
  const participants = tx
    .select({ id: seriesParticipants.seriesId })
    .from(seriesParticipants)
    .where(eq(seriesParticipants.seriesId, tutoringSeries.id));
  await tx.delete(tutoringSeries).where(and(inArray(tutoringSeries.id, seriesIds), notExists(participants)));
}

async function removeSessionsWithoutParticipants(tx: Queryable, sessionIds: string[]) {
  const participants = tx
    .select({ id: sessionParticipants.sessionId })
    .from(sessionParticipants)
    .where(eq(sessionParticipants.sessionId, tutoringSessions.id));
  const emptied = and(inArray(tutoringSessions.id, sessionIds), notExists(participants));

  await tx.delete(tutoringSessions).where(and(emptied, isNull(tutoringSessions.seriesId)));
  const cancelled = await tx
    .update(tutoringSessions)
    .set({ status: "cancelled", content: null, description: null })
    .where(and(emptied, isNotNull(tutoringSessions.seriesId)))
    .returning({ id: tutoringSessions.id });
  const cancelledIds = cancelled.map(({ id }) => id);
  await tx.delete(sessionRecords).where(inArray(sessionRecords.sessionId, cancelledIds));
  await tx.delete(sessionMaterials).where(inArray(sessionMaterials.sessionId, cancelledIds));
}
