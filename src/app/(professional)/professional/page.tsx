import type { Metadata } from "next";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { clockInSaoPaulo } from "@/lib/calendar";
import { formatDayTitle } from "@/lib/date-format";
import { greetingAt } from "@/lib/day-period";
import { requireUser } from "@/modules/identity/session";
import { getDay } from "@/modules/professional/agenda";
import type { Occurrence } from "@/modules/professional/occurrences";
import { sessionName, sessionState } from "@/modules/professional/presentation";
import { EmptyWindow } from "./_components/empty-window";
import { NewSessionButton } from "./_components/new-session-button";
import { MaterialsPanel } from "./_components/materials-panel";
import { SessionCard } from "./_components/session-card";

export const metadata: Metadata = { title: "Hoje" };

function describeDay(sessions: Occurrence[], hour: number) {
  const planned = sessions.filter((session) => sessionState(session) === "planned");
  const next = planned.find((session) => session.hour > hour);
  const current = planned.find((session) => session.hour === hour);
  if (current) return `A monitoria das ${current.hour}h é com ${sessionName(current)}.`;
  if (next) return `A próxima monitoria é às ${next.hour}h, com ${sessionName(next)}.`;
  if (planned.length === 1) return "Falta registrar uma monitoria.";
  if (planned.length > 1) return `Falta registrar ${planned.length} monitorias.`;
  return sessions.length > 0 ? "Nenhuma monitoria pendente." : "Nenhuma monitoria hoje.";
}

export default async function TodayPage() {
  const user = await requireUser();
  const { date, hour } = clockInSaoPaulo();
  const day = await getDay(db, user.id, date);
  const active = day.slots.flatMap((slot) => (slot.status === "busy" ? [slot.session] : []));
  const sessions = [...active, ...day.cancelled].sort((a, b) => a.hour - b.hour);
  const hasMaterials = active.some(({ materials }) => materials.length > 0);

  return (
    <div className="view">
      <header className="greeting">
        <ViewTitle className="greeting-title">{greetingAt(hour)}</ViewTitle>
        <p className="greeting-text">
          {formatDayTitle(date)}. {describeDay(sessions, hour)}
        </p>
      </header>
      <div className={hasMaterials ? "columns" : undefined}>
        <section className="panel" aria-labelledby="sessions-title">
          <div className="panel-header">
            <h2 className="display panel-title" id="sessions-title">
              Monitorias de hoje
            </h2>
          </div>
          {sessions.length > 0 ? (
            <div className="session-list">
              {sessions.map((session) => (
                <SessionCard key={session.ref} session={session} />
              ))}
            </div>
          ) : (
            <div className="message">
              <EmptyWindow />
              <p>Nenhuma monitoria marcada para hoje.</p>
              <NewSessionButton />
            </div>
          )}
        </section>
        {hasMaterials && <MaterialsPanel title="Materiais de hoje" sessions={sessions} />}
      </div>
    </div>
  );
}
