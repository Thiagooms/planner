import type { Metadata } from "next";
import Link from "next/link";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { addDays, clockInSaoPaulo, isIsoDate } from "@/lib/calendar";
import { formatWeekTitle } from "@/lib/date-format";
import { requireUser } from "@/modules/identity/session";
import { getWeek } from "@/modules/professional/agenda";
import { listBlocks } from "@/modules/professional/blocks";
import { BlockButton } from "../_components/block-button";
import { BlockList } from "../_components/block-list";
import { SessionCard } from "../_components/session-card";
import { WeekGrid } from "../_components/week-grid";

export const metadata: Metadata = { title: "Semana" };

const count = (total: number, singular: string, plural: string) => `${total} ${total === 1 ? singular : plural}`;

export default async function WeekPage({ searchParams }: PageProps<"/professional/week">) {
  const user = await requireUser();
  const { date } = await searchParams;
  const today = clockInSaoPaulo().date;
  const reference = typeof date === "string" && isIsoDate(date) ? date : today;
  const days = await getWeek(db, user.id, reference);
  const [monday, sunday] = [days[0].date, days[days.length - 1].date];
  const blocks = await listBlocks(db, user.id, monday, sunday);
  const slots = days.flatMap((day) => day.slots);
  const cancelled = days.flatMap((day) => day.cancelled);
  const total = (status: string) => slots.filter((slot) => slot.status === status).length;
  const isCurrentWeek = monday <= today && today <= sunday;

  return (
    <div className="view" key={monday}>
      <header className="view-header">
        <div>
          <ViewTitle>{formatWeekTitle(monday, sunday)}</ViewTitle>
          <p>
            {count(total("busy"), "monitoria", "monitorias")},{" "}
            {count(total("free"), "horário livre", "horários livres")} e{" "}
            {count(total("blocked"), "bloqueado", "bloqueados")}.
          </p>
        </div>
        <nav className="flex flex-wrap gap-2" aria-label="Trocar de semana">
          <Link className="button button-secondary button-compact" href={`/professional/week?date=${addDays(monday, -7)}`}>
            Semana anterior
          </Link>
          {!isCurrentWeek && (
            <Link className="button button-secondary button-compact" href="/professional/week">
              Semana atual
            </Link>
          )}
          <Link className="button button-secondary button-compact" href={`/professional/week?date=${addDays(monday, 7)}`}>
            Próxima semana
          </Link>
        </nav>
      </header>
      <WeekGrid days={days} today={today} />
      {cancelled.length > 0 && (
        <section className="panel" aria-labelledby="cancelled-title">
          <div className="panel-header">
            <h2 className="display panel-title" id="cancelled-title">
              Canceladas nesta semana
            </h2>
          </div>
          <div className="session-list">
            {cancelled.map((session) => (
              <SessionCard key={session.ref} session={session} showDate />
            ))}
          </div>
        </section>
      )}
      <section className="panel" aria-labelledby="blocks-title">
        <div className="panel-header">
          <h2 className="display panel-title" id="blocks-title">
            Períodos bloqueados
          </h2>
          <BlockButton date={isCurrentWeek ? today : monday} />
        </div>
        <BlockList blocks={blocks} />
      </section>
    </div>
  );
}
