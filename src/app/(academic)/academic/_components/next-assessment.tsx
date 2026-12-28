import { Icon } from "@/components/icon";
import { daysBetween } from "@/lib/calendar";
import { formatDayChoice, formatDayTitle, formatTime } from "@/lib/date-format";
import type { Assessment } from "@/modules/academic/assessments";
import { ASSESSMENT_KINDS, countdownLabel, runwayTo } from "@/modules/academic/presentation";

export function NextAssessment({ assessment, today }: { assessment: Assessment; today: string }) {
  const { title, course, date, startMinute, weight, kind } = assessment;
  const days = daysBetween(today, date);
  const time = startMinute === null ? "" : `, às ${formatTime(startMinute)}`;
  const runway = runwayTo(date, today);

  return (
    <section className="panel countdown" data-hue={course.hue} aria-labelledby="next-title">
      <div className="countdown-main">
        <p className="display countdown-number">
          {days > 1 ? (
            <>
              {days} <span>dias</span>
            </>
          ) : (
            countdownLabel(date, today)
          )}
        </p>
        <div>
          <h2 className="display countdown-title wrap-anywhere" id="next-title">
            {title}
          </h2>
          <p className="countdown-meta">
            {ASSESSMENT_KINDS[kind].label} de {course.name}
          </p>
          <p className="countdown-meta">
            {formatDayTitle(date)}
            {time}.{weight !== null && ` Peso ${weight}%.`}
          </p>
        </div>
      </div>
      {runway.length > 0 && (
        <ol className="runway" aria-label="Dias até a avaliação">
          {runway.map((day) => {
            const [weekday, dayOfMonth] = formatDayChoice(day).split(" ");
            return (
              <li key={day} data-target={day === date ? "" : undefined} aria-current={day === today ? "date" : undefined}>
                <span>{day === today ? "Hoje" : weekday}</span>
                <strong>{dayOfMonth}</strong>
                {day === date && <Icon name="exam" />}
                {day === date && <span className="sr-only">{title}</span>}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
