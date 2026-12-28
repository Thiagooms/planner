"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { PlannedOccurrence } from "@/modules/professional/planned-content";
import { BlockDialog } from "./block-dialog";
import type { SlotChoice } from "./slot-picker";
import { NewSessionDialog } from "./new-session-dialog";
import { SessionDialog } from "./session-dialog";

type OpenDialog =
  | { type: "new"; slot: SlotChoice | null }
  | { type: "session"; session: PlannedOccurrence }
  | { type: "block"; date: string };

type Agenda = {
  openNewSession: (slot?: SlotChoice) => void;
  openSession: (session: PlannedOccurrence) => void;
  openBlock: (date: string) => void;
};

const AgendaContext = createContext<Agenda | null>(null);

export function useAgenda() {
  const agenda = useContext(AgendaContext);
  if (!agenda) throw new Error("useAgenda precisa de AgendaProvider");
  return agenda;
}

export function AgendaProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [agenda] = useState<Agenda>(() => ({
    openNewSession: (slot) => setDialog({ type: "new", slot: slot ?? null }),
    openSession: (session) => setDialog({ type: "session", session }),
    openBlock: (date) => setDialog({ type: "block", date }),
  }));
  const close = () => setDialog(null);

  return (
    <AgendaContext value={agenda}>
      {children}
      {dialog?.type === "new" && <NewSessionDialog slot={dialog.slot} onClose={close} />}
      {dialog?.type === "session" && <SessionDialog session={dialog.session} onClose={close} />}
      {dialog?.type === "block" && <BlockDialog date={dialog.date} onClose={close} />}
    </AgendaContext>
  );
}
