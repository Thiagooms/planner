import type { IconName } from "@/components/icon";
import type { GradedActivity, Occurrence, SessionKind } from "./occurrences";
import { plannedContent, type PlannedOccurrence } from "./planned-content";

export type SessionState = "planned" | "done" | "absent" | "cancelled";

type KindInfo = { group: "recurring" | "oneoff"; label: string; icon: IconName };

export const KINDS: Record<SessionKind, KindInfo> = {
  fixed_support: { group: "recurring", label: "Apoio fixo", icon: "repeat" },
  continuous_review: { group: "recurring", label: "Revisão contínua", icon: "repeat" },
  makeup: { group: "oneoff", label: "Reposição", icon: "single" },
  extra_help: { group: "oneoff", label: "Reforço pontual", icon: "single" },
};

export const STATES: Record<SessionState, { label: string; icon: IconName | null }> = {
  planned: { label: "Prevista", icon: null },
  done: { label: "Realizada", icon: "check" },
  absent: { label: "Falta", icon: "absent" },
  cancelled: { label: "Cancelada", icon: "cancel" },
};

export const ACTIVITY_KINDS: Record<GradedActivity["kind"], string> = {
  exam: "Prova",
  makeup_exam: "Reposição de prova",
  recovery: "Recuperação",
  activity: "Atividade",
};

export const ACTIVITY_STATUSES: Record<GradedActivity["status"], string> = {
  pending: "Pendente",
  delivered: "Entregue",
};

export function sessionState({ status, record }: Pick<Occurrence, "status" | "record">): SessionState {
  if (status === "cancelled") return "cancelled";
  if (!record) return "planned";
  return record.outcome === "completed" ? "done" : "absent";
}

export function sessionName({ students, description }: Pick<Occurrence, "students" | "description">) {
  const [first, ...others] = students;
  if (!first) return description ?? "Sem aluno";
  return others.length === 0 ? first.fullName : `${first.fullName} e mais ${others.length}`;
}

export function kindDescription({ kind, intervalWeeks }: Pick<Occurrence, "kind" | "intervalWeeks">) {
  const { label } = KINDS[kind];
  if (intervalWeeks === null) return label;
  return `${label}, ${intervalWeeks === 1 ? "toda semana" : "a cada duas semanas"}`;
}

export const sessionTopic = (session: Pick<PlannedOccurrence, "record" | "content" | "planned">) =>
  session.record?.workedContent ?? plannedContent(session) ?? "Sem conteúdo";

export const toOptions = <Value extends string>(labels: Record<Value, string>) =>
  (Object.keys(labels) as Value[]).map((value) => ({ value, label: labels[value] }));

export const describeStudent = (student: { englishLevel: string | null; originClass: string | null }) =>
  [student.englishLevel && `Nível ${student.englishLevel}`, student.originClass && `Turma ${student.originClass}`]
    .filter(Boolean)
    .join(", ") || "Sem nível nem turma de origem";
