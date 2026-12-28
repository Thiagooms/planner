import { eq } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import { users } from "@/modules/identity/schema";

export function changeAgenda<Result>(db: Database, userId: string, change: (tx: Queryable) => Promise<Result>) {
  return db.transaction(async (tx) => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("no key update");
    return change(tx);
  });
}
