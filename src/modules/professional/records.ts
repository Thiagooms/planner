import { and, eq, inArray } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import { todayInSaoPaulo } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { changeAgenda } from "./agenda-lock";
import type { GradedActivity, Occurrence, SessionRecord } from "./occurrences";
import { gradedActivities, sessionParticipants, sessionRecords } from "./schema";
import { requireOccurrence, saveOccurrence } from "./sessions";

export type RecordInput = {
  outcome: SessionRecord["outcome"];
  workedContent?: string | null;
  notes?: string | null;
  absentStudentIds: string[];
  activities: Omit<GradedActivity, "id">[];
};

export type GradedActivityChanges = Partial<Omit<GradedActivity, "id" | "studentId">>;

export function saveRecord(
  db: Database,
  userId: string,
  ref: string,
  input: RecordInput,
  today = todayInSaoPaulo(),
) {
  return changeAgenda(db, userId, async (tx) => {
    const occurrence = await requireOccurrence(tx, userId, ref);
    assertCanRecord(occurrence, today);
    const absentStudentIds = resolveAbsences(occurrence, input);
    assertParticipants(occurrence, input.activities.map(({ studentId }) => studentId));

    const sessionId = await saveOccurrence(tx, userId, occurrence);
    await clearRecord(tx, userId, sessionId);
    await tx.insert(sessionRecords).values({
      sessionId,
      userId,
      outcome: input.outcome,
      workedContent: input.outcome === "missed" ? null : resolveContent(occurrence, input),
      notes: input.notes,
    });
    await tx
      .update(sessionParticipants)
      .set({ absent: true })
      .where(and(ownParticipants(userId, sessionId), inArray(sessionParticipants.studentId, absentStudentIds)));
    if (input.activities.length > 0) {
      await tx.insert(gradedActivities).values(input.activities.map((item) => ({ ...item, sessionId, userId })));
    }
    return requireOccurrence(tx, userId, ref);
  });
}

export function deleteRecord(db: Database, userId: string, ref: string) {
  return changeAgenda(db, userId, async (tx) => {
    const { sessionId, record } = await requireOccurrence(tx, userId, ref);
    if (!sessionId || !record) throw new DomainError("not_found", "Essa monitoria não tem registro.");
    await clearRecord(tx, userId, sessionId);
  });
}

export async function updateGradedActivity(
  db: Queryable,
  userId: string,
  activityId: string,
  changes: GradedActivityChanges,
): Promise<GradedActivity> {
  const [activity] = await db
    .update(gradedActivities)
    .set(changes)
    .where(and(eq(gradedActivities.id, activityId), eq(gradedActivities.userId, userId)))
    .returning({
      id: gradedActivities.id,
      studentId: gradedActivities.studentId,
      kind: gradedActivities.kind,
      status: gradedActivities.status,
      supportScore: gradedActivities.supportScore,
      notes: gradedActivities.notes,
    });
  if (!activity) throw new DomainError("not_found", "Atividade avaliativa não encontrada.");
  return activity;
}

async function clearRecord(tx: Queryable, userId: string, sessionId: string) {
  await tx
    .delete(sessionRecords)
    .where(and(eq(sessionRecords.userId, userId), eq(sessionRecords.sessionId, sessionId)));
  await tx.update(sessionParticipants).set({ absent: false }).where(ownParticipants(userId, sessionId));
}

const ownParticipants = (userId: string, sessionId: string) =>
  and(eq(sessionParticipants.userId, userId), eq(sessionParticipants.sessionId, sessionId));

const resolveContent = (occurrence: Occurrence, { workedContent }: RecordInput) =>
  workedContent === undefined ? occurrence.content : workedContent;

function assertCanRecord({ status, date }: Occurrence, today: string) {
  if (status === "cancelled") {
    throw new DomainError("session_cancelled", "Essa monitoria foi cancelada e não pode ser registrada.");
  }
  if (date > today) {
    throw new DomainError("session_in_future", "Essa monitoria ainda não aconteceu.", { date });
  }
}

function resolveAbsences(occurrence: Occurrence, { outcome, absentStudentIds }: RecordInput) {
  assertParticipants(occurrence, absentStudentIds);
  const studentIds = occurrence.students.map(({ id }) => id);
  if (outcome === "missed") return studentIds;
  if (studentIds.length > 0 && studentIds.every((id) => absentStudentIds.includes(id))) {
    throw new DomainError("invalid_attendance", "Se todos faltaram, registre a monitoria como falta.");
  }
  return absentStudentIds;
}

function assertParticipants(occurrence: Occurrence, studentIds: string[]) {
  const isParticipant = (studentId: string) => occurrence.students.some(({ id }) => id === studentId);
  if (!studentIds.every(isParticipant)) {
    throw new DomainError("invalid_attendance", "Escolha apenas alunos que participam dessa monitoria.");
  }
}
