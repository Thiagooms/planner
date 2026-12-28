import type { Database } from "@/db/client";
import { monthGridOf, weekdayOf, weekOf, type IsoDate } from "@/lib/calendar";
import { getAvailability, hoursOn, type AvailabilityWindow } from "./availability";
import { findBlock, loadOccurrences, type BlockedPeriod } from "./occurrences";
import type { PlannedOccurrence } from "./planned-content";
import { withPlannedTopics } from "./planned-topics";

export type Slot =
  | { hour: number; status: "free" }
  | { hour: number; status: "blocked"; reason: string | null }
  | { hour: number; status: "busy"; session: PlannedOccurrence };

export type AgendaDay = { date: IsoDate; weekday: number; slots: Slot[]; cancelled: PlannedOccurrence[] };

export async function getDay(db: Database, userId: string, date: IsoDate) {
  const [day] = await getDays(db, userId, [date]);
  return day;
}

export const getWeek = (db: Database, userId: string, date: IsoDate) => getDays(db, userId, weekOf(date));

export const getMonth = (db: Database, userId: string, date: IsoDate) => getDays(db, userId, monthGridOf(date));

function getDays(db: Database, userId: string, dates: IsoDate[]) {
  return db.transaction(
    async (tx) => {
      const windows = await getAvailability(tx, userId);
      const { blocks, occurrences } = await loadOccurrences(tx, userId, dates[0], dates[dates.length - 1]);
      const planned = await withPlannedTopics(tx, userId, occurrences);
      return dates.map((date) => buildDay(date, windows, blocks, planned));
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

export function buildDay(
  date: IsoDate,
  windows: AvailabilityWindow[],
  blocks: BlockedPeriod[],
  occurrences: PlannedOccurrence[],
): AgendaDay {
  const ofDay = occurrences.filter((occurrence) => occurrence.date === date);
  const active = ofDay.filter(({ status }) => status !== "cancelled");
  const hours = [...new Set([...hoursOn(windows, date), ...active.map(({ hour }) => hour)])].sort((a, b) => a - b);

  const slots = hours.map((hour): Slot => {
    const session = active.find((occurrence) => occurrence.hour === hour);
    if (session) return { hour, status: "busy", session };
    const block = findBlock(blocks, date, hour);
    if (block) return { hour, status: "blocked", reason: block.reason };
    return { hour, status: "free" };
  });
  return { date, weekday: weekdayOf(date), slots, cancelled: ofDay.filter(({ status }) => status === "cancelled") };
}
