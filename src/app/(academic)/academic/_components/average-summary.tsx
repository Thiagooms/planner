import type { CSSProperties } from "react";
import { averageOf, type CourseAverage, type GradedItem } from "@/modules/academic/grades";
import { formatGrade } from "@/modules/academic/presentation";

const MAX_GRADE = 10;

function describeAverage(average: CourseAverage) {
  if (average.kind === "none") return "Sem média ainda";
  if (average.kind === "missing_weight") return `Informe o peso de ${average.titles.join(", ")} para calcular a média`;
  return average.kind === "weighted" ? "Média ponderada" : "Média simples, sem pesos";
}

function describeGraded(graded: number, total: number) {
  if (total === 0) return "Nenhuma avaliação cadastrada";
  const assessments = total === 1 ? "avaliação" : "avaliações";
  return graded === 0 ? `Nenhuma nota em ${total} ${assessments}` : `${graded} de ${total} ${assessments} com nota`;
}

export function AverageSummary({ assessments }: { assessments: GradedItem[] }) {
  const average = averageOf(assessments);
  const value = "value" in average ? average.value : null;

  return (
    <div className="course-average">
      <strong className="average-ring display">
        <svg viewBox="0 0 80 80" aria-hidden="true">
          <circle className="ring-track" cx="40" cy="40" r="35" pathLength="100" />
          {value !== null && value > 0 && (
            <circle
              className="ring-value"
              cx="40"
              cy="40"
              r="35"
              pathLength="100"
              style={{ "--value": (value / MAX_GRADE) * 100 } as CSSProperties}
            />
          )}
        </svg>
        {value === null ? <span aria-hidden="true">–</span> : formatGrade(value)}
      </strong>
      <div className="min-w-0 wrap-anywhere">
        <p className="stat-label">{describeAverage(average)}</p>
        <p className="stat-note">{describeGraded(average.graded, assessments.length)}</p>
      </div>
    </div>
  );
}
