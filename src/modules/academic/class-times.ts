import type { ClassTime } from "./courses";

const overlap = (a: ClassTime, b: ClassTime) =>
  a.weekday === b.weekday && a.startMinute < b.endMinute && b.startMinute < a.endMinute;

export const hasOverlap = (times: ClassTime[]) =>
  times.some((time, index) => times.slice(index + 1).some((other) => overlap(time, other)));
