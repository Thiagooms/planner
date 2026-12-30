import Link from "next/link";
import type { ReactNode } from "react";
import { firstOfMonth } from "@/lib/calendar";
import { formatDayChoice, formatDayTitle } from "@/lib/date-format";
import { Icon, type IconName } from "./icon";

export type MonthDay = {
  date: string;
  totals: { value: number; label: string; icon?: IconName }[];
  note?: { icon: IconName; label: string };
  entries: { key: string; content: ReactNode }[];
  action?: ReactNode;
};
type MonthGridProps = { days: MonthDay[]; month: string; today: string; weekPath: string };

const DAYS_IN_WEEK = 7;
const SHOWN_ENTRIES = 4;

export function MonthGrid({ days, month, today, weekPath }: MonthGridProps) {
  return (
    <div className="panel month">
      <div className="month-weekdays" aria-hidden="true">
        {days.slice(0, DAYS_IN_WEEK).map(({ date }) => (
          <span key={date}>{formatDayChoice(date).split(" ")[0]}</span>
        ))}
      </div>
      <ol className="month-days">
        {days.map(({ date, totals, note, entries, action }) => (
          <li key={date}>
            <Link
              className="month-day"
              href={`${weekPath}?date=${date}`}
              data-outside={firstOfMonth(date) === month ? undefined : ""}
              data-today={date === today ? "" : undefined}
            >
              <span className="month-number" aria-hidden="true">
                {Number(date.slice(-2))}
              </span>
              <span className="month-date">
                {formatDayTitle(date)}
                {date === today && ", hoje"}
              </span>
              {totals
                .filter(({ value }) => value > 0)
                .map(({ value, label, icon }) => (
                  <span className="month-total" key={label} data-plain={icon && ""}>
                    {icon && <Icon name={icon} />}
                    {value}
                    <span className="sr-only"> {label}</span>
                  </span>
                ))}
              {note && (
                <span className="month-note">
                  <Icon name={note.icon} />
                  <span>{note.label}</span>
                </span>
              )}
              {entries.length > 0 && (
                <ul className="month-entries">
                  {entries.slice(0, SHOWN_ENTRIES).map(({ key, content }) => (
                    <li key={key}>{content}</li>
                  ))}
                  {entries.length > SHOWN_ENTRIES && <li>Mais {entries.length - SHOWN_ENTRIES}</li>}
                </ul>
              )}
            </Link>
            {action}
          </li>
        ))}
      </ol>
    </div>
  );
}
