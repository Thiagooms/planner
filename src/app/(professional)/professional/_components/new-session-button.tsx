"use client";

import { useAgenda } from "./agenda-provider";

export function NewSessionButton() {
  const { openNewSession } = useAgenda();
  return (
    <button className="button button-primary" type="button" onClick={() => openNewSession()}>
      Marcar monitoria
    </button>
  );
}
