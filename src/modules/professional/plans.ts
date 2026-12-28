import { and, desc, eq, isNull } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import { addDays, todayInSaoPaulo, type IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { changeAgenda } from "./agenda-lock";
import { loadOccurrences, occurrenceRef, type Occurrence } from "./occurrences";
import { distributeTopics, type PlanQueue, type PlanSlot, type Topic } from "./plan-queue";
import { loadQueues } from "./planned-topics";
import { planTopics, sessionParticipants, studentPlans, tutoringSessions } from "./schema";
import { requireOccurrence, saveOccurrence } from "./sessions";
import { getStudent } from "./students";

const MAX_PENDING_TOPICS = 100;
const HORIZON_IN_DAYS = 365;
const SHOWN_COMPLETED_TOPICS = 3;

const topicNotFound = () => new DomainError("not_found", "Conteúdo não encontrado no plano.");

export async function getStudentPlan(db: Queryable, userId: string, studentId: string, today = todayInSaoPaulo()) {
  await getStudent(db, userId, studentId);
  const queue = await loadQueue(db, userId, studentId);
  const completed = await loadCompleted(db, userId, studentId);
  if (!queue) return { completed, slots: [], undated: [] };

  const slots = await loadSlots(db, userId, queue, today);
  const lastPlanned = slots.findLastIndex(({ status }) => status === "topic" || status === "skipped");
  const dated = new Set(slots.flatMap(({ topic }) => (topic ? [topic.id] : [])));
  return {
    completed,
    slots: slots.slice(0, lastPlanned + 1),
    undated: queue.topics.filter(({ id }) => !dated.has(id)),
  };
}

export type StudentPlan = Awaited<ReturnType<typeof getStudentPlan>>;

export function addTopics(
  db: Database,
  userId: string,
  studentId: string,
  titles: string[],
  today = todayInSaoPaulo(),
) {
  return changeAgenda(db, userId, async (tx) => {
    await getStudent(tx, userId, studentId);
    const pending = (await loadQueue(tx, userId, studentId))?.topics ?? [];
    assertFits(pending.length + titles.length);
    if (pending.length === 0) {
      await tx
        .insert(studentPlans)
        .values({ studentId, userId, startedOn: today })
        .onConflictDoUpdate({ target: studentPlans.studentId, set: { startedOn: today } });
    }
    await saveOrder(tx, userId, pending);
    await tx
      .insert(planTopics)
      .values(titles.map((title, index) => ({ userId, studentId, title, position: pending.length + index + 1 })));
    return getStudentPlan(tx, userId, studentId, today);
  });
}

export function updateTopic(
  db: Database,
  userId: string,
  topicId: string,
  { title, position }: { title?: string; position?: number },
) {
  return changeAgenda(db, userId, async (tx) => {
    const studentId = await requirePendingTopic(tx, userId, topicId);
    if (title !== undefined) await tx.update(planTopics).set({ title }).where(ownTopic(userId, topicId));
    if (position === undefined) return;
    const topics = (await loadQueue(tx, userId, studentId))?.topics ?? [];
    const others = topics.filter(({ id }) => id !== topicId);
    const moved = topics.filter(({ id }) => id === topicId);
    await saveOrder(tx, userId, [...others.slice(0, position - 1), ...moved, ...others.slice(position - 1)]);
  });
}

export function deleteTopic(db: Database, userId: string, topicId: string) {
  return changeAgenda(db, userId, async (tx) => {
    await requirePendingTopic(tx, userId, topicId);
    await tx.delete(planTopics).where(ownTopic(userId, topicId));
  });
}

export function restoreTopic(
  db: Database,
  userId: string,
  topicId: string,
  { studentId, title, position }: { studentId: string; title: string; position: number },
) {
  return changeAgenda(db, userId, async (tx) => {
    await getStudent(tx, userId, studentId);
    const queue = await loadQueue(tx, userId, studentId);
    if (!queue) throw topicNotFound();
    assertFits(queue.topics.length + 1);
    const restored = await tx
      .insert(planTopics)
      .values({ id: topicId, userId, studentId, title, position })
      .onConflictDoNothing()
      .returning({ id: planTopics.id, title: planTopics.title });
    if (restored.length === 0) throw new DomainError("already_restored", "Esse conteúdo já está no plano.");
    const others = queue.topics;
    await saveOrder(tx, userId, [...others.slice(0, position - 1), ...restored, ...others.slice(position - 1)]);
  });
}

function assertFits(total: number) {
  if (total > MAX_PENDING_TOPICS) {
    throw new DomainError("plan_full", `O plano aceita até ${MAX_PENDING_TOPICS} conteúdos pendentes.`);
  }
}

export function pushTopic(
  db: Database,
  userId: string,
  studentId: string,
  ref: string,
  confirmedRefs: string[],
  today = todayInSaoPaulo(),
) {
  return changeAgenda(db, userId, async (tx) => {
    await getStudent(tx, userId, studentId);
    const queue = await loadQueue(tx, userId, studentId);
    const before = queue ? await loadSlots(tx, userId, queue, today) : [];
    const target = before.find(({ session }) => session.ref === ref);
    if (target?.status === "skipped") return;
    if (!queue || !target?.topic) {
      throw new DomainError("nothing_to_push", "Não há conteúdo do plano nessa data.");
    }

    const affected = findSharedChanges(queue, before, ref);
    if (affected.some((session) => !confirmedRefs.includes(session.ref))) {
      throw new DomainError("confirmation_required", "Isso muda o conteúdo de monitorias com outros alunos.", {
        sessions: affected,
      });
    }
    const sessionId = await saveOccurrence(tx, userId, target.session);
    await setSkipsPlan(tx, userId, studentId, sessionId, true);
  });
}

export function undoPush(db: Database, userId: string, studentId: string, ref: string) {
  return changeAgenda(db, userId, async (tx) => {
    const { sessionId } = await requireOccurrence(tx, userId, ref);
    if (sessionId) await setSkipsPlan(tx, userId, studentId, sessionId, false);
  });
}

export async function completeTopics(tx: Queryable, userId: string, sessionId: string, topicIds: string[]) {
  for (const topicId of topicIds) {
    await tx.update(planTopics).set({ completedSessionId: sessionId }).where(ownTopic(userId, topicId));
  }
}

export async function reopenTopics(tx: Queryable, userId: string, sessionId: string) {
  const reopened = await tx
    .update(planTopics)
    .set({ completedSessionId: null, position: 0 })
    .where(and(eq(planTopics.userId, userId), eq(planTopics.completedSessionId, sessionId)))
    .returning({ id: planTopics.id, studentId: planTopics.studentId, title: planTopics.title });
  for (const { id, studentId } of reopened) {
    const topics = (await loadQueue(tx, userId, studentId))?.topics ?? [];
    const others = topics.filter((topic) => topic.id !== id);
    await saveOrder(tx, userId, [...topics.filter((topic) => topic.id === id), ...others]);
  }
  return reopened;
}

export async function includeInPlan(tx: Queryable, userId: string, studentIds: string[], date: IsoDate) {
  for (const queue of await loadQueues(tx, userId, studentIds)) {
    if (queue.startedOn <= date) continue;
    await tx
      .update(studentPlans)
      .set({ startedOn: date })
      .where(and(eq(studentPlans.userId, userId), eq(studentPlans.studentId, queue.studentId)));
  }
}

async function loadQueue(db: Queryable, userId: string, studentId: string): Promise<PlanQueue | undefined> {
  const [queue] = await loadQueues(db, userId, [studentId]);
  return queue;
}

async function loadSlots(db: Queryable, userId: string, queue: PlanQueue, today: IsoDate) {
  if (queue.topics.length === 0) return [];
  const { occurrences } = await loadOccurrences(db, userId, queue.startedOn, addDays(today, HORIZON_IN_DAYS));
  return distributeTopics(queue, occurrences);
}

async function loadCompleted(db: Queryable, userId: string, studentId: string) {
  const rows = await db
    .select({
      id: planTopics.id,
      title: planTopics.title,
      sessionId: tutoringSessions.id,
      seriesId: tutoringSessions.seriesId,
      seriesDate: tutoringSessions.seriesDate,
      date: tutoringSessions.date,
      hour: tutoringSessions.hour,
    })
    .from(planTopics)
    .innerJoin(tutoringSessions, eq(tutoringSessions.id, planTopics.completedSessionId))
    .where(and(eq(planTopics.userId, userId), eq(planTopics.studentId, studentId)))
    .orderBy(desc(tutoringSessions.date), desc(tutoringSessions.hour))
    .limit(SHOWN_COMPLETED_TOPICS);
  return rows
    .map(({ sessionId, seriesId, seriesDate, ...topic }) => ({
      ...topic,
      ref: seriesId && seriesDate ? occurrenceRef(seriesId, seriesDate) : sessionId,
    }))
    .reverse();
}

function findSharedChanges(queue: PlanQueue, before: PlanSlot[], ref: string): Occurrence[] {
  const sessions = before.map(({ session }) =>
    session.ref === ref
      ? { ...session, skippedStudentIds: [...session.skippedStudentIds, queue.studentId] }
      : session,
  );
  const after = distributeTopics(queue, sessions);
  return before
    .filter(({ session, topic }, index) => session.students.length > 1 && topic?.title !== after[index].topic?.title)
    .map(({ session }) => session);
}

async function requirePendingTopic(tx: Queryable, userId: string, topicId: string) {
  const [topic] = await tx
    .select({ studentId: planTopics.studentId })
    .from(planTopics)
    .where(and(ownTopic(userId, topicId), isNull(planTopics.completedSessionId)));
  if (!topic) throw topicNotFound();
  return topic.studentId;
}

async function saveOrder(tx: Queryable, userId: string, topics: Topic[]) {
  for (const [index, { id }] of topics.entries()) {
    await tx
      .update(planTopics)
      .set({ position: index + 1 })
      .where(ownTopic(userId, id));
  }
}

const setSkipsPlan = (tx: Queryable, userId: string, studentId: string, sessionId: string, skipsPlan: boolean) =>
  tx
    .update(sessionParticipants)
    .set({ skipsPlan })
    .where(
      and(
        eq(sessionParticipants.userId, userId),
        eq(sessionParticipants.sessionId, sessionId),
        eq(sessionParticipants.studentId, studentId),
      ),
    );

const ownTopic = (userId: string, topicId: string) => and(eq(planTopics.userId, userId), eq(planTopics.id, topicId));
