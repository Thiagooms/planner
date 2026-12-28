import type { Metadata } from "next";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { addDays, todayInSaoPaulo } from "@/lib/calendar";
import { formatDayTitle } from "@/lib/date-format";
import { requireUser } from "@/modules/identity/session";
import { getDay } from "@/modules/professional/agenda";
import { EmptyWindow } from "../_components/empty-window";
import { MaterialsPanel } from "../_components/materials-panel";
import { SessionCard } from "../_components/session-card";

export const metadata: Metadata = { title: "Amanhã" };

export default async function TomorrowPage() {
  const user = await requireUser();
  const date = addDays(todayInSaoPaulo(), 1);
  const { slots } = await getDay(db, user.id, date);
  const sessions = slots.flatMap((slot) => (slot.status === "busy" ? [slot.session] : []));

  return (
    <div className="view">
      <header className="view-header">
        <div>
          <ViewTitle>Amanhã</ViewTitle>
          <p>{formatDayTitle(date)}.</p>
        </div>
      </header>
      {sessions.length > 0 ? (
        <div className="columns">
          <section className="panel" aria-labelledby="sessions-title">
            <div className="panel-header">
              <h2 className="display panel-title" id="sessions-title">
                Monitorias de amanhã
              </h2>
            </div>
            <div className="session-list">
              {sessions.map((session) => (
                <SessionCard key={session.ref} session={session} />
              ))}
            </div>
          </section>
          <MaterialsPanel
            title="Materiais a preparar"
            emptyText="Nenhum material anotado. Abra uma monitoria para anotar o que imprimir ou separar."
            sessions={sessions}
          />
        </div>
      ) : (
        <section className="panel message">
          <EmptyWindow />
          <p>Nenhuma monitoria marcada para amanhã.</p>
        </section>
      )}
    </div>
  );
}
