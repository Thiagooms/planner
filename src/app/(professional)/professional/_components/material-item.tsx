"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { ToggleItem } from "@/components/toggle-item";
import { callApi } from "@/lib/api-client";
import type { Material } from "@/modules/professional/occurrences";

type MaterialItemProps = { material: Material; onChange?: (material: Material) => void; children?: ReactNode };

export function MaterialItem({ material, onChange, children }: MaterialItemProps) {
  const router = useRouter();

  async function toggle(isReady: boolean) {
    const changed = await callApi<Material>("PATCH", `professional/materials/${material.id}`, { isReady });
    onChange?.(changed);
    router.refresh();
  }

  return (
    <ToggleItem label={material.label} checked={material.isReady} onToggle={toggle}>
      {material.url && (
        <a
          className="button button-quiet button-compact"
          href={material.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Abrir link: ${material.label}, em outra aba`}
        >
          Abrir link
        </a>
      )}
      {children}
    </ToggleItem>
  );
}
