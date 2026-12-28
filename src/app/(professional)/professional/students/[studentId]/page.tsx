import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewTitle } from "@/components/view-title";
import { db } from "@/db";
import { todayInSaoPaulo } from "@/lib/calendar";
import { formatFullDate } from "@/lib/date-format";
import { DomainError } from "@/lib/domain-error";
import { requireUser } from "@/modules/identity/session";
import { getStudentHistory } from "@/modules/professional/history";
import { idInput } from "@/modules/professional/inputs";
import { ACTIVITY_KINDS, ACTIVITY_STATUSES, describeStudent, KINDS } from "@/modules/professional/presentation";
import { getStudentPlan } from "@/modules/professional/plans";
import { ActivityStatusButton } from "../../_components/activity-status-button";
import { DeleteStudentButton } from "../../_components/delete-student-button";
import { ExerciseRequestButton } from "../../_components/exercise-request-dialog";
import { PlanPanel } from "../../_components/plan-panel";
import { StudentButton } from "../../_components/student-dialog";

export const metadata: Metadata = { title: "Aluno" };

type Entry = Awaited<ReturnType<typeof getStudentHistory>>["entries"][number];

async function loadHistory(userId: string, studentId: string) {
  const id = idInput.safeParse(studentId);
  if (!id.success) notFound();
  try {
    return await getStudentHistory(db, userId, id.data);
  } catch (error) {
    if (error instanceof DomainError && error.code === "not_found") notFound();
    throw error;
  }
}

export default async function StudentPage({ params }: PageProps<"/professional/students/[studentId]">) {
  const user = await requireUser();
  const { student, entries } = await loadHistory(user.id, (await params).studentId);

  const today = todayInSaoPaulo();
  const plan = await getStudentPlan(db, user.id, student.id, today);
  const nextTopic = [...plan.slots.map(({ topic }) => topic), ...plan.undated].find(Boolean)?.title;
  const lastContent = entries.find(({ workedContent }) => workedContent)?.workedContent;

  return (
    <div className="view">
      <header className="view-header">
        <div className="min-w-0">
          <ViewTitle className="view-title wrap-anywhere">{student.fullName}</ViewTitle>
          <p>{describeStudent(student)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExerciseRequestButton
            fullName={student.fullName}
            level={student.englishLevel}
            topic={nextTopic ?? lastContent ?? null}
          />
          <StudentButton label="Editar cadastro" student={student} />
          <DeleteStudentButton studentId={student.id} fullName={student.fullName} />
        </div>
      </header>
      <div className="columns">
        <PlanPanel studentId={student.id} plan={plan} today={today} />
        <section className="panel" aria-labelledby="history-title">
          <div className="panel-header">
            <h2 className="display panel-title" id="history-title">
              Histórico
            </h2>
          </div>
          {entries.length > 0 ? (
            <ul className="rows">
              {entries.map((entry) => (
                <HistoryEntry key={entry.ref} entry={entry} />
              ))}
            </ul>
          ) : (
            <div className="message">
              <p>Nenhuma monitoria registrada. O histórico aparece depois do primeiro registro.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function HistoryEntry({ entry }: { entry: Entry }) {
  const isMissed = entry.outcome === "missed";
  return (
    <li className="row">
      <div className="row-main wrap-anywhere">
        {isMissed ? "Falta" : (entry.workedContent ?? "Sem conteúdo")}
        <small>
          {formatFullDate(entry.date)}, {entry.hour}h. {KINDS[entry.kind].label}.
        </small>
        {entry.notes && <small className="whitespace-pre-line">{entry.notes}</small>}
        {entry.activities.length > 0 && (
          <ul className="mt-2 grid gap-2">
            {entry.activities.map((activity) => (
              <li className="flex flex-wrap items-center gap-2" key={activity.id}>
                <span>{ACTIVITY_KINDS[activity.kind]}</span>
                <span className={`tag ${activity.status === "delivered" ? "tag-success" : "tag-warning"}`}>
                  {ACTIVITY_STATUSES[activity.status]}
                </span>
                {activity.supportScore && <span className="panel-note">Apoio: {activity.supportScore}</span>}
                {activity.notes && <span className="panel-note">{activity.notes}</span>}
                <ActivityStatusButton activity={activity} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
