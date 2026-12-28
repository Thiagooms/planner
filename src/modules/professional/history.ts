import { and, asc, desc, eq } from "drizzle-orm";
import type { Queryable } from "@/db/client";
import { loadActivities, occurrenceRef, withoutSession } from "./occurrences";
import { gradedActivities, sessionParticipants, sessionRecords, students, tutoringSessions } from "./schema";
import { getStudent } from "./students";

export async function getStudentHistory(db: Queryable, userId: string, studentId: string) {
  const student = await getStudent(db, userId, studentId);
  const rows = await db
    .select({
      sessionId: tutoringSessions.id,
      seriesId: tutoringSessions.seriesId,
      seriesDate: tutoringSessions.seriesDate,
      date: tutoringSessions.date,
      hour: tutoringSessions.hour,
      kind: tutoringSessions.kind,
      absent: sessionParticipants.absent,
      workedContent: sessionRecords.workedContent,
      notes: sessionRecords.notes,
    })
    .from(sessionRecords)
    .innerJoin(tutoringSessions, eq(tutoringSessions.id, sessionRecords.sessionId))
    .innerJoin(sessionParticipants, eq(sessionParticipants.sessionId, sessionRecords.sessionId))
    .where(and(eq(sessionRecords.userId, userId), eq(sessionParticipants.studentId, studentId)))
    .orderBy(desc(tutoringSessions.date), desc(tutoringSessions.hour));
  const activities = await loadActivities(db, userId, rows.map(({ sessionId }) => sessionId));

  const entries = rows.map(({ sessionId, seriesId, seriesDate, absent, ...session }) => ({
    ref: seriesId && seriesDate ? occurrenceRef(seriesId, seriesDate) : sessionId,
    ...session,
    outcome: absent ? ("missed" as const) : ("completed" as const),
    activities: activities
      .filter((activity) => activity.sessionId === sessionId && activity.studentId === studentId)
      .map(withoutSession),
  }));
  return { student, entries };
}

export function listPendingActivities(db: Queryable, userId: string) {
  return db
    .select({
      id: gradedActivities.id,
      kind: gradedActivities.kind,
      notes: gradedActivities.notes,
      supportScore: gradedActivities.supportScore,
      date: tutoringSessions.date,
      student: { id: students.id, fullName: students.fullName },
    })
    .from(gradedActivities)
    .innerJoin(tutoringSessions, eq(tutoringSessions.id, gradedActivities.sessionId))
    .innerJoin(students, eq(students.id, gradedActivities.studentId))
    .where(and(eq(gradedActivities.userId, userId), eq(gradedActivities.status, "pending")))
    .orderBy(asc(tutoringSessions.date), asc(tutoringSessions.hour), asc(gradedActivities.createdAt));
}

export type PendingActivity = Awaited<ReturnType<typeof listPendingActivities>>[number];
