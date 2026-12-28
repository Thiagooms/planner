"use client";

import { useAgenda } from "./agenda-provider";

export function BlockButton({ date }: { date: string }) {
  const { openBlock } = useAgenda();
  return (
    <button className="button button-secondary button-compact" type="button" onClick={() => openBlock(date)}>
      Bloquear período
    </button>
  );
}
