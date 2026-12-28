import { asc, eq } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import { weekdayOf, type IsoDate } from "@/lib/calendar";
import { changeAgenda } from "./agenda-lock";
import { availabilityWindows } from "./schema";

export type AvailabilityWindow = { weekday: number; startHour: number; endHour: number };

const TUESDAY_TO_SATURDAY = [2, 3, 4, 5, 6];
const DEFAULT_AVAILABILITY: AvailabilityWindow[] = TUESDAY_TO_SATURDAY.map((weekday) => ({
  weekday,
  startHour: 16,
  endHour: 20,
}));

export async function getAvailability(db: Queryable, userId: string): Promise<AvailabilityWindow[]> {
  const windows = await db
    .select({
      weekday: availabilityWindows.weekday,
      startHour: availabilityWindows.startHour,
      endHour: availabilityWindows.endHour,
    })
    .from(availabilityWindows)
    .where(eq(availabilityWindows.userId, userId))
    .orderBy(asc(availabilityWindows.weekday));
  return windows.length > 0 ? windows : DEFAULT_AVAILABILITY;
}

export function replaceAvailability(db: Database, userId: string, windows: AvailabilityWindow[]) {
  return changeAgenda(db, userId, async (tx) => {
    await tx.delete(availabilityWindows).where(eq(availabilityWindows.userId, userId));
    await tx.insert(availabilityWindows).values(windows.map((window) => ({ ...window, userId })));
    return getAvailability(tx, userId);
  });
}

export function hoursOn(windows: AvailabilityWindow[], date: IsoDate): number[] {
  const window = windows.find(({ weekday }) => weekday === weekdayOf(date));
  if (!window) return [];
  return Array.from({ length: window.endHour - window.startHour }, (_, offset) => window.startHour + offset);
}
