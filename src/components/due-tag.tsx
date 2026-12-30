import { addDays } from "@/lib/calendar";
import { formatShortDate } from "@/lib/date-format";
import { Icon } from "./icon";

export function DueTag({ dueOn, isDone, today }: { dueOn: string; isDone: boolean; today: string }) {
  if (isDone) return <span className="tag">{formatShortDate(dueOn)}</span>;
  if (dueOn < today) return <span className="tag tag-danger">Atrasado, {formatShortDate(dueOn)}</span>;
  if (dueOn === today) {
    return (
      <span className="tag tag-warning">
        <Icon name="warning" />
        Hoje
      </span>
    );
  }
  return <span className="tag">{dueOn === addDays(today, 1) ? "Amanhã" : formatShortDate(dueOn)}</span>;
}
