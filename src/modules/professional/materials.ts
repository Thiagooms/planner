import { and, eq } from "drizzle-orm";
import type { Database, Queryable } from "@/db/client";
import { DomainError } from "@/lib/domain-error";
import { changeAgenda } from "./agenda-lock";
import type { Material } from "./occurrences";
import { sessionMaterials } from "./schema";
import { requireOccurrence, saveOccurrence } from "./sessions";

export type MaterialInput = { label: string; url: string | null };

const materialColumns = {
  id: sessionMaterials.id,
  label: sessionMaterials.label,
  url: sessionMaterials.url,
  isReady: sessionMaterials.isReady,
};

const ownMaterial = (userId: string, materialId: string) =>
  and(eq(sessionMaterials.userId, userId), eq(sessionMaterials.id, materialId));
const materialNotFound = () => new DomainError("not_found", "Material não encontrado.");

export function addMaterial(db: Database, userId: string, ref: string, input: MaterialInput): Promise<Material> {
  return changeAgenda(db, userId, async (tx) => {
    const occurrence = await requireOccurrence(tx, userId, ref);
    if (occurrence.status === "cancelled") {
      throw new DomainError("session_cancelled", "Essa monitoria foi cancelada e não recebe materiais.");
    }
    const sessionId = await saveOccurrence(tx, userId, occurrence);
    const [material] = await tx
      .insert(sessionMaterials)
      .values({ ...input, sessionId, userId })
      .returning(materialColumns);
    return material;
  });
}

export async function updateMaterial(
  db: Queryable,
  userId: string,
  materialId: string,
  changes: Partial<Omit<Material, "id">>,
): Promise<Material> {
  const [material] = await db
    .update(sessionMaterials)
    .set(changes)
    .where(ownMaterial(userId, materialId))
    .returning(materialColumns);
  if (!material) throw materialNotFound();
  return material;
}

export async function deleteMaterial(db: Queryable, userId: string, materialId: string) {
  const deleted = await db
    .delete(sessionMaterials)
    .where(ownMaterial(userId, materialId))
    .returning({ id: sessionMaterials.id });
  if (deleted.length === 0) throw materialNotFound();
}
