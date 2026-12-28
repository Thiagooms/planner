import { and, eq, notInArray } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { changeAgenda } from "./agenda-lock";
import { findOccurrence, type Occurrence, type SessionKind } from "./occurrences";
import { sessionParticipants, tutoringSessions } from "./schema";
import { assertSlotAvailable } from "./slots";
import { requireStudents } from "./students";

export type SessionInput = {
  date: IsoDate;
  hour: number;
  kind: SessionKind;
  studentIds: string[];
  content?: string | null;
  description?: string | null;
};

export function createSession(db: Database, userId: string, input: SessionInput) {
  return changeAgenda(db, userId, async (tx) => {
    const { studentIds, ...session } = input;
    assertIdentified(studentIds, session.description);
    await assertSlotAvailable(tx, userId, session);
    await requireStudents(tx, userId, studentIds);
    const [{ id }] = await tx
      .insert(tutoringSessions)
      .values({ ...session, userId })
      .returning({ id: tutoringSessions.id });
    await replaceParticipants(tx, userId, id, studentIds);
    return requireOccurrence(tx, userId, id);
  });
}

export function updateSession(db: Database, userId: string, ref: string, changes: Partial<SessionInput>) {
  return changeAgenda(db, userId, async (tx) => {
    const current = await requireOccurrence(tx, userId, ref);
    if (current.status === "cancelled") {
      throw new DomainError("session_cancelled", "Essa monitoria foi cancelada e não pode ser alterada.");
    }
    assertNotRecorded(current);

    const { studentIds = current.students.map(({ id }) => id), ...fields } = changes;
    const next = { ...pickFields(current), ...fields };
    assertIdentified(studentIds, next.description);
    if (next.date !== current.date || next.hour !== current.hour) {
      await assertSlotAvailable(tx, userId, next, ref);
    }
    if (changes.studentIds) await requireStudents(tx, userId, studentIds);

    const sessionId = await saveOccurrence(tx, userId, current);
    await tx.update(tutoringSessions).set(next).where(ownSession(userId, sessionId));
    if (changes.studentIds) await replaceParticipants(tx, userId, sessionId, studentIds);
    return requireOccurrence(tx, userId, ref);
  });
}

export function cancelSession(db: Database, userId: string, ref: string) {
  return changeAgenda(db, userId, async (tx) => {
    await cancelOccurrence(tx, userId, await requireOccurrence(tx, userId, ref));
    return requireOccurrence(tx, userId, ref);
  });
}

export function restoreSession(db: Database, userId: string, ref: string) {
  return changeAgenda(db, userId, async (tx) => {
    const occurrence = await requireOccurrence(tx, userId, ref);
    if (occurrence.status !== "cancelled" || !occurrence.sessionId) return occurrence;
    assertIdentified(occurrence.students.map(({ id }) => id), occurrence.description);
    await assertSlotAvailable(tx, userId, occurrence, ref);
    await tx
      .update(tutoringSessions)
      .set({ status: "scheduled" })
      .where(ownSession(userId, occurrence.sessionId));
    return requireOccurrence(tx, userId, ref);
  });
}

export async function cancelOccurrence(tx: Queryable, userId: string, occurrence: Occurrence) {
  assertNotRecorded(occurrence);
  const sessionId = await saveOccurrence(tx, userId, occurrence);
  await tx.update(tutoringSessions).set({ status: "cancelled" }).where(ownSession(userId, sessionId));
}

export async function requireOccurrence(tx: Queryable, userId: string, ref: string) {
  const occurrence = await findOccurrence(tx, userId, ref);
  if (!occurrence) throw new DomainError("not_found", "Monitoria não encontrada.");
  return occurrence;
}

export async function saveOccurrence(tx: Queryable, userId: string, occurrence: Occurrence) {
  if (occurrence.sessionId) return occurrence.sessionId;
  const { seriesId, seriesDate } = occurrence;
  const [{ id }] = await tx
    .insert(tutoringSessions)
    .values({ ...pickFields(occurrence), seriesId, seriesDate, userId })
    .returning({ id: tutoringSessions.id });
  await replaceParticipants(tx, userId, id, occurrence.students.map((student) => student.id));
  return id;
}

async function replaceParticipants(tx: Queryable, userId: string, sessionId: string, studentIds: string[]) {
  await tx
    .delete(sessionParticipants)
    .where(
      and(
        eq(sessionParticipants.userId, userId),
        eq(sessionParticipants.sessionId, sessionId),
        notInArray(sessionParticipants.studentId, studentIds),
      ),
    );
  if (studentIds.length === 0) return;
  await tx
    .insert(sessionParticipants)
    .values(studentIds.map((studentId) => ({ sessionId, studentId, userId })))
    .onConflictDoNothing();
}

const ownSession = (userId: string, sessionId: string) =>
  and(eq(tutoringSessions.userId, userId), eq(tutoringSessions.id, sessionId));

const pickFields = ({ date, hour, kind, content, description }: Occurrence) => ({
  date,
  hour,
  kind,
  content,
  description,
});

function assertNotRecorded({ record, date, hour }: Occurrence) {
  if (record) {
    throw new DomainError("session_recorded", "Essa monitoria já tem registro. Remova o registro para alterá-la.", {
      date,
      hour,
    });
  }
}

function assertIdentified(studentIds: string[], description?: string | null) {
  if (studentIds.length === 0 && !description) {
    throw new DomainError("participant_required", "Escolha um aluno ou descreva a monitoria avulsa.");
  }
}
