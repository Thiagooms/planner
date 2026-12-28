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
const monthWithYear = formatter({ month: "long", year: "numeric" });

const withoutPreposition = (text: string) => text.replaceAll(" de ", " ");

export const formatWeekday = (date: IsoDate) => capitalize(weekdayName(date).replace("-feira", ""));
export const formatShortDate = (date: IsoDate) => withoutPreposition(shortDate(date));
export const formatFullDate = (date: IsoDate) => withoutPreposition(shortDateWithYear(date));
export const formatMonthTitle = (date: IsoDate) => capitalize(monthWithYear(date));
export const formatDayChoice = (date: IsoDate) => `${capitalize(shortWeekdayName(date))} ${dayOfMonth(date)}`;
export const formatDayTitle = (date: IsoDate) => `${formatWeekday(date)}, ${longDate(date)}`;
export const formatSlot = (date: IsoDate, hour: number) => `${formatWeekday(date)}, ${formatShortDate(date)}, ${hour}h`;
export const formatPeriod = (from: IsoDate, to: IsoDate) => `${formatShortDate(from)} a ${formatShortDate(to)}`;

export function formatWeekTitle(from: IsoDate, to: IsoDate) {
  const isSameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `Semana de ${isSameMonth ? dayOfMonth(from) : longDate(from)} a ${longDate(to)}`;
}

export const WEEKDAYS = [
  { weekday: 1, label: "Segunda" },
  { weekday: 2, label: "Terça" },
  { weekday: 3, label: "Quarta" },
  { weekday: 4, label: "Quinta" },
  { weekday: 5, label: "Sexta" },
  { weekday: 6, label: "Sábado" },
  { weekday: 0, label: "Domingo" },
];

export function formatTime(minuteOfDay: number) {
  const minutes = minuteOfDay % 60;
  return `${Math.floor(minuteOfDay / 60)}h${minutes ? String(minutes).padStart(2, "0") : ""}`;
}

export const toTimeValue = (minuteOfDay: number) =>
  [Math.floor(minuteOfDay / 60), minuteOfDay % 60].map((part) => String(part).padStart(2, "0")).join(":");

export function parseTimeValue(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return value ? hours * 60 + minutes : null;
}
