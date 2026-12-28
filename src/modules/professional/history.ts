import { and, desc, eq } from "drizzle-orm";
import type { Queryable } from "@/db/client";
import { loadActivities, occurrenceRef, withoutSession } from "./occurrences";
import { sessionParticipants, sessionRecords, tutoringSessions } from "./schema";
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
