import { and, asc, eq, gte, inArray, isNull, lte, or } from "drizzle-orm";
import type { Queryable } from "@/db/client";
import { addDays, daysBetween, type IsoDate } from "@/lib/calendar";
import { occursOn, type Recurrence } from "./recurrence";
import {
  blockedPeriods,
  seriesParticipants,
  sessionKind,
  sessionParticipants,
  sessionStatus,
  students,
  tutoringSeries,
  tutoringSessions,
} from "./schema";

export type SessionKind = (typeof sessionKind.enumValues)[number];
export type SessionStatus = (typeof sessionStatus.enumValues)[number];
export type Participant = { id: string; fullName: string };
export type BlockedPeriod = { id: string; date: IsoDate; startHour: number; endHour: number; reason: string | null };

export type Occurrence = {
  ref: string;
  sessionId: string | null;
  seriesId: string | null;
  seriesDate: IsoDate | null;
  intervalWeeks: number | null;
  date: IsoDate;
  hour: number;
  kind: SessionKind;
  status: SessionStatus;
  content: string | null;
  description: string | null;
  students: Participant[];
};

type Series = Recurrence & { id: string; kind: SessionKind };
type SessionRow = typeof tutoringSessions.$inferSelect;

export const occurrenceRef = (seriesId: string, seriesDate: IsoDate) => `${seriesId}_${seriesDate}`;

export const findBlock = (blocks: BlockedPeriod[], date: IsoDate, hour: number) =>
  blocks.find((block) => block.date === date && block.startHour <= hour && hour < block.endHour);

export function loadBlocks(db: Queryable, userId: string, from: IsoDate, to?: IsoDate): Promise<BlockedPeriod[]> {
  return db
    .select({
      id: blockedPeriods.id,
      date: blockedPeriods.date,
      startHour: blockedPeriods.startHour,
      endHour: blockedPeriods.endHour,
      reason: blockedPeriods.reason,
    })
    .from(blockedPeriods)
    .where(
      and(
        eq(blockedPeriods.userId, userId),
        gte(blockedPeriods.date, from),
        to === undefined ? undefined : lte(blockedPeriods.date, to),
      ),
    )
    .orderBy(asc(blockedPeriods.date), asc(blockedPeriods.startHour));
}

export async function loadOccurrences(db: Queryable, userId: string, from: IsoDate, to: IsoDate) {
  const { blocks, saved, projected } = await collectOccurrences(db, userId, from, to);
  const occurrences = [...saved.filter(({ date }) => from <= date && date <= to), ...projected].sort(
    (first, second) => first.date.localeCompare(second.date) || first.hour - second.hour,
  );
  return { blocks, occurrences };
}

export async function findOccurrence(db: Queryable, userId: string, ref: string) {
  const [sessionId, seriesDate] = ref.split("_");
  const date = seriesDate ?? (await findSessionDate(db, userId, sessionId));
  if (!date) return undefined;
  const { saved, projected } = await collectOccurrences(db, userId, date, date);
  return [...saved, ...projected].find((occurrence) => occurrence.ref === ref);
}

async function findSessionDate(db: Queryable, userId: string, sessionId: string) {
  const [session] = await db
    .select({ date: tutoringSessions.date })
    .from(tutoringSessions)
    .where(and(eq(tutoringSessions.userId, userId), eq(tutoringSessions.id, sessionId)));
  return session?.date;
}

async function collectOccurrences(db: Queryable, userId: string, from: IsoDate, to: IsoDate) {
  const blocks = await loadBlocks(db, userId, from, to);
  const series = await loadSeries(db, userId, from, to);
  const saved = await loadSessions(db, userId, from, to);
  const savedRefs = new Set(saved.map(({ ref }) => ref));
  const projected = series.flatMap((item) =>
    datesBetween(from, to)
      .filter((date) => occursOn(item, date) && !findBlock(blocks, date, item.hour))
      .map((date) => projectOccurrence(item, date))
      .filter(({ ref }) => !savedRefs.has(ref)),
  );
  return { blocks, saved, projected };
}

const datesBetween = (from: IsoDate, to: IsoDate) =>
  Array.from({ length: daysBetween(from, to) + 1 }, (_, offset) => addDays(from, offset));

function projectOccurrence(series: Series & { students: Participant[] }, date: IsoDate): Occurrence {
  return {
    ref: occurrenceRef(series.id, date),
    sessionId: null,
    seriesId: series.id,
    seriesDate: date,
    intervalWeeks: series.intervalWeeks,
    date,
    hour: series.hour,
    kind: series.kind,
    status: "scheduled",
    content: null,
    description: null,
    students: series.students,
  };
}

async function loadSeries(db: Queryable, userId: string, from: IsoDate, to: IsoDate) {
  const series: Series[] = await db
    .select({
      id: tutoringSeries.id,
      kind: tutoringSeries.kind,
      startDate: tutoringSeries.startDate,
      endDate: tutoringSeries.endDate,
      hour: tutoringSeries.hour,
      intervalWeeks: tutoringSeries.intervalWeeks,
    })
    .from(tutoringSeries)
    .where(
      and(
        eq(tutoringSeries.userId, userId),
        lte(tutoringSeries.startDate, to),
        or(isNull(tutoringSeries.endDate), gte(tutoringSeries.endDate, from)),
      ),
    );
  const participants = await db
    .select({ ownerId: seriesParticipants.seriesId, id: students.id, fullName: students.fullName })
    .from(seriesParticipants)
    .innerJoin(students, eq(students.id, seriesParticipants.studentId))
    .where(and(eq(seriesParticipants.userId, userId), inArray(seriesParticipants.seriesId, series.map(({ id }) => id))))
    .orderBy(asc(students.fullName));
  return series.map((item) => ({ ...item, students: participantsOf(participants, item.id) }));
}

async function loadSessions(db: Queryable, userId: string, from: IsoDate, to: IsoDate) {
  const rows = await db
    .select({ session: tutoringSessions, intervalWeeks: tutoringSeries.intervalWeeks })
    .from(tutoringSessions)
    .leftJoin(tutoringSeries, eq(tutoringSeries.id, tutoringSessions.seriesId))
    .where(
      and(
        eq(tutoringSessions.userId, userId),
        or(
          and(gte(tutoringSessions.date, from), lte(tutoringSessions.date, to)),
          and(gte(tutoringSessions.seriesDate, from), lte(tutoringSessions.seriesDate, to)),
        ),
      ),
    );
  const participants = await db
    .select({ ownerId: sessionParticipants.sessionId, id: students.id, fullName: students.fullName })
    .from(sessionParticipants)
    .innerJoin(students, eq(students.id, sessionParticipants.studentId))
    .where(and(eq(sessionParticipants.userId, userId), inArray(sessionParticipants.sessionId, rows.map(({ session }) => session.id))))
    .orderBy(asc(students.fullName));
  return rows.map(({ session, intervalWeeks }) =>
    toOccurrence(session, intervalWeeks, participantsOf(participants, session.id)),
  );
}

function toOccurrence(row: SessionRow, intervalWeeks: number | null, participants: Participant[]): Occurrence {
  return {
    ref: row.seriesId && row.seriesDate ? occurrenceRef(row.seriesId, row.seriesDate) : row.id,
    sessionId: row.id,
    seriesId: row.seriesId,
    seriesDate: row.seriesDate,
    intervalWeeks,
    date: row.date,
    hour: row.hour,
    kind: row.kind,
    status: row.status,
    content: row.content,
    description: row.description,
    students: participants,
  };
}

const participantsOf = (participants: (Participant & { ownerId: string })[], ownerId: string): Participant[] =>
  participants.filter((item) => item.ownerId === ownerId).map(({ id, fullName }) => ({ id, fullName }));
