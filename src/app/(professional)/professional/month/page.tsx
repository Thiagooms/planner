import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { MonthGrid, type MonthDay } from "@/components/month-grid";
import { MonthNav } from "@/components/period-nav";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { firstOfMonth, isStorableDate, todayInSaoPaulo } from "@/lib/calendar";
import { count } from "@/lib/count";
import { formatMonthTitle } from "@/lib/date-format";
import { requireUser } from "@/modules/identity/session";
import { getMonth, type AgendaDay } from "@/modules/professional/agenda";
import type { PlannedOccurrence } from "@/modules/professional/planned-content";
import { KINDS, sessionName, sessionState, STATES } from "@/modules/professional/presentation";

export const metadata: Metadata = { title: "Mês" };

const sessionsOf = ({ slots }: AgendaDay) => slots.flatMap((slot) => (slot.status === "busy" ? [slot.session] : []));
const isBlocked = ({ slots }: AgendaDay) => slots.some(({ status }) => status === "blocked");

function toMonthDay(day: AgendaDay): MonthDay {
  const sessions = sessionsOf(day);
  const isWholeDay = day.slots.every(({ status }) => status === "blocked");
  return {
    date: day.date,
    totals: [{ value: sessions.length, label: sessions.length === 1 ? "monitoria" : "monitorias" }],
    note: isBlocked(day) ? { icon: "lock", label: isWholeDay ? "Bloqueado" : "Bloqueio parcial" } : undefined,
    entries: sessions.map((session) => ({ key: session.ref, content: <SessionEntry session={session} /> })),
  };
}

export default async function MonthPage({ searchParams }: PageProps<"/professional/month">) {
  const user = await requireUser();
  const { date } = await searchParams;
  const today = todayInSaoPaulo();
  const month = firstOfMonth(typeof date === "string" && isStorableDate(date) ? date : today);
  const days = await getMonth(db, user.id, month);
  const ofMonth = days.filter((day) => firstOfMonth(day.date) === month);
  const sessions = ofMonth.flatMap(sessionsOf).length;
  const blocked = ofMonth.filter(isBlocked).length;

  return (
    <div className="view" key={month}>
      <header className="view-header">
        <div>
          <ViewTitle>{formatMonthTitle(month)}</ViewTitle>
          <p>
            {count(sessions, "monitoria", "monitorias")} e {count(blocked, "dia", "dias")} com bloqueio. Escolha um dia
            para abrir a semana.
          </p>
        </div>
        <MonthNav path="/professional/month" month={month} isCurrentMonth={month === firstOfMonth(today)} />
      </header>
      <MonthGrid days={days.map(toMonthDay)} month={month} today={today} weekPath="/professional/week" />
    </div>
  );
}

function SessionEntry({ session }: { session: PlannedOccurrence }) {
  const kind = KINDS[session.kind];
  const { label, icon } = STATES[sessionState(session)];
  const [firstName, ...lastNames] = sessionName(session).split(" ");
  return (
    <span className="month-entry" data-kind={kind.group}>
      <Icon name={kind.icon} />
      <span className="month-entry-name">
        {session.hour}h {firstName}
        <span className="sr-only">
          {" "}
          {lastNames.join(" ")}, {kind.label}, {label.toLowerCase()}
        </span>
      </span>
      {icon && <Icon name={icon} />}
    </span>
  );
}
