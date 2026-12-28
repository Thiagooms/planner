import { Icon } from "@/components/icon";
import { summarizeAbsences } from "@/modules/academic/presentation";

const MAX_PIPS = 40;

export function AbsenceSummary({ used, limit }: { used: number; limit: number | null }) {
  const { title, detail, tone } = summarizeAbsences(used, limit);

  return (
    <div>
      <p className="stat-label">{title}</p>
      {limit !== null && limit <= MAX_PIPS && (
        <ul className="pips" aria-hidden="true">
          {Array.from({ length: limit }, (_, index) => (
            <li key={index} data-used={index < used ? "" : undefined} />
          ))}
        </ul>
      )}
      {tone ? (
        <p className={`tag tag-${tone}`}>
          <Icon name="warning" />
          {detail}
        </p>
      ) : (
        <p className="stat-note">{detail}</p>
      )}
    </div>
  );
}
