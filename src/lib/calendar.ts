export type IsoDate = string;

const DAY_IN_MS = 86_400_000;
const DAYS_IN_WEEK = 7;
const TIME_ZONE = "America/Sao_Paulo";

const localDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const toEpochDay = (date: IsoDate) => Date.parse(`${date}T00:00:00Z`) / DAY_IN_MS;
const fromEpochDay = (day: number): IsoDate => new Date(day * DAY_IN_MS).toISOString().slice(0, 10);

export function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toEpochDay(value)) && fromEpochDay(toEpochDay(value)) === value;
}

export const todayInSaoPaulo = (now = new Date()): IsoDate => localDateFormat.format(now);

export const addDays = (date: IsoDate, days: number) => fromEpochDay(toEpochDay(date) + days);

export const daysBetween = (from: IsoDate, to: IsoDate) => toEpochDay(to) - toEpochDay(from);

export const weekdayOf = (date: IsoDate) => new Date(toEpochDay(date) * DAY_IN_MS).getUTCDay();

export function weekOf(date: IsoDate): IsoDate[] {
  const monday = addDays(date, -((weekdayOf(date) + 6) % DAYS_IN_WEEK));
  return Array.from({ length: DAYS_IN_WEEK }, (_, offset) => addDays(monday, offset));
}

export const firstOfMonth = (date: IsoDate): IsoDate => `${date.slice(0, 7)}-01`;

export function shiftMonth(date: IsoDate, months: number): IsoDate {
  const [year, month] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + months, 1)).toISOString().slice(0, 10);
}

export function monthGridOf(date: IsoDate): IsoDate[] {
  const [start] = weekOf(firstOfMonth(date));
  const end = weekOf(addDays(shiftMonth(date, 1), -1))[DAYS_IN_WEEK - 1];
  return Array.from({ length: daysBetween(start, end) + 1 }, (_, offset) => addDays(start, offset));
}

const localHourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", hourCycle: "h23" });

export const clockInSaoPaulo = (now = new Date()) => ({
  date: todayInSaoPaulo(now),
  hour: Number(localHourFormat.format(now)),
});

export const isStorableDate = (value: string) =>
  isIsoDate(value) && value >= "2000-01-01" && value <= "2100-12-31";
