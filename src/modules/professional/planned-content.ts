import type { Occurrence } from "./occurrences";

export type PlannedTopic = { id: string; studentId: string; title: string };
export type PlannedOccurrence = Occurrence & { planned: PlannedTopic[] };

export const plannedContent = ({ content, planned }: Pick<PlannedOccurrence, "content" | "planned">) =>
  content ?? ([...new Set(planned.map(({ title }) => title))].join("; ") || null);
