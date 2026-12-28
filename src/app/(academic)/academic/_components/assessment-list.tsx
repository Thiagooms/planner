"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { ToggleItem } from "@/components/toggle-item";
import { callApi } from "@/lib/api-client";
import { formatFullDate, formatTime } from "@/lib/date-format";
import type { Assessment } from "@/modules/academic/assessments";
import { ASSESSMENT_KINDS, countdownLabel, formatGrade, statusLabel } from "@/modules/academic/presentation";
import { AssessmentDialog, type CourseOption } from "./assessment-dialog";
import { CourseCode } from "./course-code";

type AssessmentListProps = { assessments: Assessment[]; courses: CourseOption[]; today: string };

const describe = ({ kind, course, date, startMinute, weight }: Assessment) =>
  [
    `${ASSESSMENT_KINDS[kind].label} de ${course.name}`,
    `${formatFullDate(date)}${startMinute === null ? "" : `, às ${formatTime(startMinute)}`}`,
    weight !== null && `Peso ${weight}%`,
  ]
    .filter(Boolean)
    .join(". ");

export function AssessmentList({ assessments, courses, today }: AssessmentListProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<Assessment | null>(null);
  const toggledId = useRef<string | null>(null);

  useEffect(() => {
    if (toggledId.current && document.activeElement === document.body) {
      document.getElementById(`assessment-${toggledId.current}`)?.querySelector("input")?.focus();
    }
    toggledId.current = null;
  }, [assessments]);

  const isLate = ({ status, date }: Assessment) => status === "pending" && date < today;
  const groups = [
    { title: "Falta dar baixa", items: assessments.filter(isLate) },
    { title: "Próximas", items: assessments.filter((item) => item.status === "pending" && !isLate(item)) },
    { title: "Concluídas", items: assessments.filter(({ status }) => status === "completed") },
  ].filter(({ items }) => items.length > 0);

  async function toggle(id: string, isCompleted: boolean) {
    toggledId.current = id;
    await callApi("PATCH", `academic/assessments/${id}`, { status: isCompleted ? "completed" : "pending" });
    router.refresh();
  }

  return (
    <>
      {groups.map(({ title, items }, index) => (
        <section className="panel" key={title} aria-labelledby={`group-${index}`}>
          <div className="panel-header">
            <h2 className="display panel-title" id={`group-${index}`}>
              {title}
            </h2>
          </div>
          <ul>
            {items.map((assessment) => (
              <ToggleItem
                key={assessment.id}
                id={`assessment-${assessment.id}`}
                label={assessment.title}
                detail={describe(assessment)}
                checked={assessment.status === "completed"}
                lead={<CourseCode course={assessment.course} />}
                onToggle={(isCompleted) => toggle(assessment.id, isCompleted)}
              >
                <SituationTag assessment={assessment} today={today} />
                <button
                  className="button button-quiet button-compact"
                  type="button"
                  aria-label={`Editar ${assessment.title} de ${assessment.course.name}`}
                  onClick={() => setEditing(assessment)}
                >
                  Editar
                </button>
              </ToggleItem>
            ))}
          </ul>
        </section>
      ))}
      {editing && <AssessmentDialog courses={courses} assessment={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function SituationTag({ assessment, today }: { assessment: Assessment; today: string }) {
  const { status, date, kind, grade } = assessment;
  if (grade !== null) return <span className="tag tag-success">Nota {formatGrade(grade)}</span>;
  if (status === "completed") return <span className="tag tag-success">{statusLabel(assessment)}, sem nota</span>;
  if (date < today) return <span className="tag tag-danger">{ASSESSMENT_KINDS[kind].overdue}</span>;
  if (date === today) {
    return (
      <span className="tag tag-warning">
        <Icon name="warning" />
        Hoje
      </span>
    );
  }
  return <span className="tag">{countdownLabel(date, today)}</span>;
}
