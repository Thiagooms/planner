import Link from "next/link";
import { addDays, shiftMonth } from "@/lib/calendar";

type PeriodLink = { label: string; date?: string };

function PeriodNav({ label, path, links }: { label: string; path: string; links: PeriodLink[] }) {
  return (
    <nav className="flex flex-wrap gap-2" aria-label={label}>
      {links.map((link) => (
        <Link
          className="button button-secondary button-compact"
          key={link.label}
          href={link.date ? `${path}?date=${link.date}` : path}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

type WeekNavProps = { path: string; monday: string; isCurrentWeek: boolean };

export function WeekNav({ path, monday, isCurrentWeek }: WeekNavProps) {
  return (
    <PeriodNav
      label="Trocar de semana"
      path={path}
      links={[
        { label: "Semana anterior", date: addDays(monday, -7) },
        ...(isCurrentWeek ? [] : [{ label: "Semana atual" }]),
        { label: "Próxima semana", date: addDays(monday, 7) },
      ]}
    />
  );
}

type MonthNavProps = { path: string; month: string; isCurrentMonth: boolean };

export function MonthNav({ path, month, isCurrentMonth }: MonthNavProps) {
  return (
    <PeriodNav
      label="Trocar de mês"
      path={path}
      links={[
        { label: "Mês anterior", date: shiftMonth(month, -1) },
        ...(isCurrentMonth ? [] : [{ label: "Mês atual" }]),
        { label: "Próximo mês", date: shiftMonth(month, 1) },
      ]}
    />
  );
}
