import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { Queryable } from "@/db/client";
import { loadOccurrences, type Occurrence } from "./occurrences";
import { distributeTopics, type PlanQueue } from "./plan-queue";
import type { PlannedOccurrence, PlannedTopic } from "./planned-content";
import { planTopics, studentPlans } from "./schema";

export async function loadQueues(db: Queryable, userId: string, studentIds: string[]): Promise<PlanQueue[]> {
  const plans = await db
    .select({ studentId: studentPlans.studentId, startedOn: studentPlans.startedOn })
    .from(studentPlans)
    .where(and(eq(studentPlans.userId, userId), inArray(studentPlans.studentId, studentIds)));
  const topics = await db
    .select({ id: planTopics.id, title: planTopics.title, studentId: planTopics.studentId })
    .from(planTopics)
    .where(
      and(
        eq(planTopics.userId, userId),
        inArray(planTopics.studentId, plans.map(({ studentId }) => studentId)),
        isNull(planTopics.completedSessionId),
      ),
    )
    .orderBy(asc(planTopics.position), asc(planTopics.createdAt));
  return plans.map((plan) => ({
    ...plan,
    topics: topics.filter(({ studentId }) => studentId === plan.studentId).map(({ id, title }) => ({ id, title })),
  }));
}

export async function withPlannedTopics(
  db: Queryable,
  userId: string,
  occurrences: Occurrence[],
): Promise<PlannedOccurrence[]> {
  const planned = new Map<string, PlannedTopic[]>();
  const add = (ref: string, topic: PlannedTopic) => planned.set(ref, [...(planned.get(ref) ?? []), topic]);

  for (const { sessionId, ...topic } of await loadCompletedTopics(db, userId, occurrences)) {
    const session = occurrences.find((occurrence) => occurrence.sessionId === sessionId);
    if (session) add(session.ref, topic);
  }

  const open = occurrences.filter(({ status, record }) => status === "scheduled" && !record);
  const studentIds = [...new Set(open.flatMap(({ students }) => students.map(({ id }) => id)))];
  const queues = (await loadQueues(db, userId, studentIds)).filter(({ topics }) => topics.length > 0);
  const [from] = queues.map(({ startedOn }) => startedOn).sort();
  const to = open.map(({ date }) => date).sort().at(-1);
  if (from && to && from <= to) {
    const { occurrences: queued } = await loadOccurrences(db, userId, from, to);
    for (const queue of queues) {
      for (const { session, topic } of distributeTopics(queue, queued)) {
        if (topic) add(session.ref, { ...topic, studentId: queue.studentId });
      }
    }
  }
  return occurrences.map((occurrence) => {
    const topics = planned.get(occurrence.ref) ?? [];
    const inStudentOrder = occurrence.students.flatMap(({ id }) => topics.filter(({ studentId }) => studentId === id));
    return { ...occurrence, planned: inStudentOrder };
  });
}

function loadCompletedTopics(db: Queryable, userId: string, occurrences: Occurrence[]) {
  const recordedIds = occurrences.flatMap(({ sessionId, record }) => (sessionId && record ? [sessionId] : []));
  return db
    .select({
      sessionId: planTopics.completedSessionId,
      id: planTopics.id,
      studentId: planTopics.studentId,
      title: planTopics.title,
    })
    .from(planTopics)
    .where(and(eq(planTopics.userId, userId), inArray(planTopics.completedSessionId, recordedIds)));
}
