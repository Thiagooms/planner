import type { Queryable } from "@/db/client";
import type { IsoDate } from "@/lib/calendar";
import { DomainError } from "@/lib/domain-error";
import { getAvailability, hoursOn } from "./availability";
import { findBlock, loadOccurrences } from "./occurrences";

export const slotTaken = (date: IsoDate, hour: number) =>
  new DomainError("slot_taken", "Já existe uma monitoria nesse horário.", { date, hour });

export async function assertInsideWindow(db: Queryable, userId: string, date: IsoDate, hour: number) {
  const hours = hoursOn(await getAvailability(db, userId), date);
  if (!hours.includes(hour)) {
    throw new DomainError("outside_window", "Esse horário está fora da janela de atendimento.", { date, hour });
  }
}

export async function assertSlotAvailable(
  db: Queryable,
  userId: string,
  { date, hour }: { date: IsoDate; hour: number },
  ignoredRef?: string,
) {
  await assertInsideWindow(db, userId, date, hour);
  const { blocks, occurrences } = await loadOccurrences(db, userId, date, date);
  if (findBlock(blocks, date, hour)) {
    throw new DomainError("slot_blocked", "Esse horário está bloqueado.", { date, hour });
  }
  const isTaken = occurrences.some(
    (occurrence) => occurrence.hour === hour && occurrence.status !== "cancelled" && occurrence.ref !== ignoredRef,
  );
  if (isTaken) throw slotTaken(date, hour);
}
