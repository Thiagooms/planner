import { and, eq, gte, notExists } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import { addDays, type IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { changeAgenda } from "./agenda-lock";
import type { SessionKind } from "./occurrences";
import { firstSharedDate, occursOn, type Recurrence } from "./recurrence";
import { seriesParticipants, sessionRecords, tutoringSeries, tutoringSessions } from "./schema";
import { assertInsideWindow, slotTaken } from "./slots";
import { requireStudents } from "./students";

export type SeriesInput = {
  kind: SessionKind;
  startDate: IsoDate;
  endDate: IsoDate | null;
  hour: number;
  intervalWeeks: number;
  studentIds: string[];
};

const seriesColumns = {
  id: tutoringSeries.id,
  kind: tutoringSeries.kind,
  startDate: tutoringSeries.startDate,
  endDate: tutoringSeries.endDate,
  hour: tutoringSeries.hour,
  intervalWeeks: tutoringSeries.intervalWeeks,
};

export function createSeries(db: Database, userId: string, input: SeriesInput) {
  return changeAgenda(db, userId, async (tx) => {
    const { studentIds, ...recurrence } = input;
    await assertInsideWindow(tx, userId, recurrence.startDate, recurrence.hour);
    await requireStudents(tx, userId, studentIds);
    await assertNoSeriesConflict(tx, userId, recurrence);
    await assertNoSessionConflict(tx, userId, recurrence);

    const [series] = await tx
      .insert(tutoringSeries)
      .values({ ...recurrence, userId })
      .returning(seriesColumns);
    await tx
      .insert(seriesParticipants)
      .values(studentIds.map((studentId) => ({ seriesId: series.id, studentId, userId })));
    return series;
  });
}

export function endSeries(db: Database, userId: string, seriesId: string, fromDate: IsoDate) {
  return changeAgenda(db, userId, async (tx) => {
    const ownSeries = and(eq(tutoringSeries.id, seriesId), eq(tutoringSeries.userId, userId));
    const [series] = await tx.select(seriesColumns).from(tutoringSeries).where(ownSeries);
    if (!series) throw new DomainError("not_found", "Recorrência não encontrada.");

    const firstRemoved = fromDate < series.startDate ? series.startDate : fromDate;
    const lastKept = addDays(firstRemoved, -1);
    if (series.endDate !== null && series.endDate <= lastKept) return series;

    const record = tx
      .select({ id: sessionRecords.sessionId })
      .from(sessionRecords)
      .where(eq(sessionRecords.sessionId, tutoringSessions.id));
    await tx
      .update(tutoringSessions)
      .set({ status: "cancelled" })
      .where(
        and(
          eq(tutoringSessions.userId, userId),
          eq(tutoringSessions.seriesId, seriesId),
          gte(tutoringSessions.seriesDate, firstRemoved),
          notExists(record),
        ),
      );
    const [ended] = await tx.update(tutoringSeries).set({ endDate: lastKept }).where(ownSeries).returning(seriesColumns);
    return ended;
  });
}

async function assertNoSeriesConflict(tx: Queryable, userId: string, recurrence: Recurrence) {
  const others = await tx
    .select(seriesColumns)
    .from(tutoringSeries)
    .where(and(eq(tutoringSeries.userId, userId), eq(tutoringSeries.hour, recurrence.hour)));
  for (const other of others) {
    const sharedDate = firstSharedDate(recurrence, other);
    if (sharedDate) throw slotTaken(sharedDate, recurrence.hour);
  }
}

async function assertNoSessionConflict(tx: Queryable, userId: string, recurrence: Recurrence) {
  const sessions = await tx
    .select({ date: tutoringSessions.date })
    .from(tutoringSessions)
    .where(
      and(
        eq(tutoringSessions.userId, userId),
        eq(tutoringSessions.hour, recurrence.hour),
        eq(tutoringSessions.status, "scheduled"),
        gte(tutoringSessions.date, recurrence.startDate),
      ),
    );
  const taken = sessions.find(({ date }) => occursOn(recurrence, date));
  if (taken) throw slotTaken(taken.date, recurrence.hour);
}
