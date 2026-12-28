"use client";

import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast";
import { callApi, errorMessage } from "@/lib/api-client";
import type { PlannedOccurrence } from "@/modules/professional/planned-content";
import { sessionName, STATES, type SessionState } from "@/modules/professional/presentation";

type RecordedState = Exclude<SessionState, "planned">;

export function useSessionActions() {
  const router = useRouter();
  const notify = useToast();

  async function undoState(session: PlannedOccurrence, state: RecordedState) {
    const path = `professional/sessions/${session.ref}`;
    if (state === "cancelled") await callApi("POST", `${path}/restore`);
    else await callApi("DELETE", `${path}/record`);
    router.refresh();
  }

  async function setState(session: PlannedOccurrence, state: RecordedState) {
    const path = `professional/sessions/${session.ref}`;
    if (state === "cancelled") await callApi("POST", `${path}/cancel`);
    else await callApi("PUT", `${path}/record`, { outcome: state === "done" ? "completed" : "missed" });
    router.refresh();
    notify(`${sessionName(session)}: ${STATES[state].label.toLowerCase()}.`, () => {
      undoState(session, state).catch((error) => notify(errorMessage(error)));
    });
  }

  return { setState, undoState };
}
