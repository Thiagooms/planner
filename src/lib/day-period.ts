export type DayPeriod = "day" | "afternoon" | "night";

export function dayPeriodAt(hour: number): DayPeriod {
  if (hour >= 5 && hour < 16) return "day";
  if (hour >= 16 && hour < 18) return "afternoon";
  return "night";
}

export function greetingAt(hour: number) {
  if (hour >= 5 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}
