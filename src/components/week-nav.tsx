import Link from "next/link";
import { addDays } from "@/lib/calendar";

type WeekNavProps = { path: string; monday: string; isCurrentWeek: boolean };

export function WeekNav({ path, monday, isCurrentWeek }: WeekNavProps) {
  return (
    <nav className="flex flex-wrap gap-2" aria-label="Trocar de semana">
      <Link className="button button-secondary button-compact" href={`${path}?date=${addDays(monday, -7)}`}>
        Semana anterior
      </Link>
      {!isCurrentWeek && (
        <Link className="button button-secondary button-compact" href={path}>
          Semana atual
        </Link>
      )}
      <Link className="button button-secondary button-compact" href={`${path}?date=${addDays(monday, 7)}`}>
        Próxima semana
      </Link>
    </nav>
  );
}
