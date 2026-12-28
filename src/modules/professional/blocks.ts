import { and, eq } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { changeAgenda } from "./agenda-lock";
import { loadBlocks, loadOccurrences } from "./occurrences";
import { blockedPeriods } from "./schema";
import { cancelOccurrence } from "./sessions";

export type BlockInput = {
  date: IsoDate;
  startHour: number;
  endHour: number;
  reason?: string | null;
  confirmedRefs: string[];
};

export const listBlocks = (db: Queryable, userId: string, from: IsoDate, to?: IsoDate) =>
  loadBlocks(db, userId, from, to);

export function createBlock(db: Database, userId: string, input: BlockInput) {
  return changeAgenda(db, userId, async (tx) => {
    const { confirmedRefs, ...block } = input;
    const { occurrences } = await loadOccurrences(tx, userId, block.date, block.date);
    const affected = occurrences.filter(
      ({ status, hour }) => status !== "cancelled" && block.startHour <= hour && hour < block.endHour,
    );
    if (affected.some(({ ref }) => !confirmedRefs.includes(ref))) {
      throw new DomainError("confirmation_required", "Há monitorias nesse período. Confirme o cancelamento delas.", {
        sessions: affected,
      });
    }

    for (const occurrence of affected) await cancelOccurrence(tx, userId, occurrence);
    const [created] = await tx
      .insert(blockedPeriods)
      .values({ ...block, userId })
      .returning({
        id: blockedPeriods.id,
        date: blockedPeriods.date,
        startHour: blockedPeriods.startHour,
        endHour: blockedPeriods.endHour,
        reason: blockedPeriods.reason,
      });
    return created;
  });
}

export function deleteBlock(db: Database, userId: string, blockId: string) {
  return changeAgenda(db, userId, async (tx) => {
    const deleted = await tx
      .delete(blockedPeriods)
      .where(and(eq(blockedPeriods.id, blockId), eq(blockedPeriods.userId, userId)))
      .returning({ id: blockedPeriods.id });
    if (deleted.length === 0) throw new DomainError("not_found", "Bloqueio não encontrado.");
  });
}
