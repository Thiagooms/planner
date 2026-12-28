import type { IsoDate } from "@/lib/calendar";
import type { Occurrence } from "./occurrences";

export type Topic = { id: string; title: string };

export type PlanSlot = {
  session: Occurrence;
  status: "topic" | "skipped" | "own_content" | "unplanned";
  topic: Topic | null;
};

export type PlanQueue = { studentId: string; startedOn: IsoDate; topics: Topic[] };

export function distributeTopics({ studentId, startedOn, topics }: PlanQueue, occurrences: Occurrence[]): PlanSlot[] {
  const pending = [...topics];
  return occurrences
    .filter(
      ({ date, status, record, students }) =>
        date >= startedOn && status === "scheduled" && !record && students.some(({ id }) => id === studentId),
    )
    .map((session) => {
      if (session.content) return { session, status: "own_content", topic: null };
      if (session.skippedStudentIds.includes(studentId)) return { session, status: "skipped", topic: null };
      const topic = pending.shift() ?? null;
      return { session, status: topic ? "topic" : "unplanned", topic };
    });
}
