import type { IsoDate } from "./calendar";

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("pt-BR", { ...options, timeZone: "UTC" });
  return (date: IsoDate) => format.format(new Date(`${date}T00:00:00Z`)).replaceAll(".", "");
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const weekdayName = formatter({ weekday: "long" });
const shortWeekdayName = formatter({ weekday: "short" });
const shortDate = formatter({ day: "numeric", month: "short" });
const shortDateWithYear = formatter({ day: "numeric", month: "short", year: "numeric" });
const longDate = formatter({ day: "numeric", month: "long" });
const dayOfMonth = formatter({ day: "numeric" });

const withoutPreposition = (text: string) => text.replaceAll(" de ", " ");

export const formatWeekday = (date: IsoDate) => capitalize(weekdayName(date).replace("-feira", ""));
export const formatShortDate = (date: IsoDate) => withoutPreposition(shortDate(date));
export const formatFullDate = (date: IsoDate) => withoutPreposition(shortDateWithYear(date));
export const formatDayChoice = (date: IsoDate) => `${capitalize(shortWeekdayName(date))} ${dayOfMonth(date)}`;
export const formatDayTitle = (date: IsoDate) => `${formatWeekday(date)}, ${longDate(date)}`;
export const formatSlot = (date: IsoDate, hour: number) => `${formatWeekday(date)}, ${formatShortDate(date)}, ${hour}h`;
export const formatPeriod = (from: IsoDate, to: IsoDate) => `${formatShortDate(from)} a ${formatShortDate(to)}`;

export function formatWeekTitle(from: IsoDate, to: IsoDate) {
  const isSameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `Semana de ${isSameMonth ? dayOfMonth(from) : longDate(from)} a ${longDate(to)}`;
}
