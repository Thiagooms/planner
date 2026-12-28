import { addDays, daysBetween, type IsoDate } from "@/lib/calendar";

export type Recurrence = {
  startDate: IsoDate;
  endDate: IsoDate | null;
  hour: number;
  intervalWeeks: number;
};

const periodInDays = (recurrence: Recurrence) => recurrence.intervalWeeks * 7;

export function occursOn(recurrence: Recurrence, date: IsoDate) {
  if (date < recurrence.startDate) return false;
  if (recurrence.endDate !== null && date > recurrence.endDate) return false;
  return daysBetween(recurrence.startDate, date) % periodInDays(recurrence) === 0;
}

export function firstSharedDate(first: Recurrence, second: Recurrence): IsoDate | null {
  if (first.hour !== second.hour) return null;
  const [earlier, later] = first.startDate <= second.startDate ? [first, second] : [second, first];
  const candidates = [later.startDate, addDays(later.startDate, 7)];
  return candidates.find((date) => occursOn(earlier, date) && occursOn(later, date)) ?? null;
}
