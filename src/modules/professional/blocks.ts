import { and, eq } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { changeAgenda } from "./agenda-lock";
import { loadBlocks, loadOccurrences } from "./occurrences";
import { blockedPeriods } from "./schema";
import { cancelOccurrence } from "./sessions";

export type BlockPeriodInput = { date: IsoDate; startHour: number; endHour: number; reason?: string | null };
export type BlockInput = BlockPeriodInput & { confirmedRefs: string[] };

const blockColumns = {
  id: blockedPeriods.id,
  date: blockedPeriods.date,
  startHour: blockedPeriods.startHour,
  endHour: blockedPeriods.endHour,
  reason: blockedPeriods.reason,
};

export const listBlocks = (db: Queryable, userId: string, from: IsoDate, to?: IsoDate) =>
  loadBlocks(db, userId, from, to);

export function createBlock(db: Database, userId: string, input: BlockInput) {
  return changeAgenda(db, userId, async (tx) => {
    const { confirmedRefs, ...block } = input;
    const affected = await findActiveSessions(tx, userId, block);
    if (affected.some(({ ref }) => !confirmedRefs.includes(ref))) {
      throw new DomainError("confirmation_required", "Há monitorias nesse período. Confirme o cancelamento delas.", {
        sessions: affected,
      });
    }

    for (const occurrence of affected) await cancelOccurrence(tx, userId, occurrence);
    const [created] = await tx
      .insert(blockedPeriods)
      .values({ ...block, userId })
      .returning(blockColumns);
    return created;
  });
}

export function restoreBlock(db: Database, userId: string, blockId: string, block: BlockPeriodInput) {
  return changeAgenda(db, userId, async (tx) => {
    const booked = (await findActiveSessions(tx, userId, block)).filter(({ sessionId }) => sessionId);
    if (booked.length > 0) throw new DomainError("slot_taken", "Já há monitoria marcada nesse período.");
    const [restored] = await tx
      .insert(blockedPeriods)
      .values({ ...block, id: blockId, userId })
      .onConflictDoNothing()
      .returning(blockColumns);
    if (!restored) throw new DomainError("already_restored", "Esse bloqueio já existe.");
    return restored;
  });
}

async function findActiveSessions(tx: Queryable, userId: string, { date, startHour, endHour }: BlockPeriodInput) {
  const { occurrences } = await loadOccurrences(tx, userId, date, date);
  return occurrences.filter(({ status, hour }) => status !== "cancelled" && startHour <= hour && hour < endHour);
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
