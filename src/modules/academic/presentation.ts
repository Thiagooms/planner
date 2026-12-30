import { addDays, daysBetween, type IsoDate } from "@/lib/calendar";
import { formatTime, WEEKDAYS } from "@/lib/date-format";
import type { Assessment, AssessmentInput } from "./assessments";
import type { ClassTime, CourseHue } from "./courses";
import type { Semester } from "./semesters";
import type { AcademicTodo } from "./todos";

export const HUES: Record<CourseHue, string> = {
  sky: "Azul",
  moss: "Verde",
  rose: "Rosa",
  plum: "Roxo",
  clay: "Terracota",
  indigo: "Índigo",
};

export const ASSESSMENT_KINDS: Record<AssessmentInput["kind"], { label: string; completed: string; overdue: string }> = {
  exam: { label: "Prova", completed: "Feita", overdue: "Já passou" },
  assignment: { label: "Trabalho", completed: "Entregue", overdue: "Atrasado" },
};

export const describeRoom = (room: string) => (/^\d/.test(room) ? `Sala ${room}` : room);

export const statusLabel = ({ kind, status }: Pick<Assessment, "kind" | "status">) =>
  status === "completed" ? ASSESSMENT_KINDS[kind].completed : "Pendente";

export function pickSemester<Term extends Pick<Semester, "startsOn" | "endsOn">>(semesters: Term[], today: IsoDate) {
  const byStart = [...semesters].sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  return byStart.find(({ endsOn }) => today <= endsOn) ?? byStart.at(-1);
}

export function countdownLabel(date: IsoDate, today: IsoDate) {
  const days = daysBetween(today, date);
  if (days === 0) return "Hoje";
  return days === 1 ? "Amanhã" : `${days} dias`;
}

const RUNWAY_DAYS = 7;

export function runwayTo(date: IsoDate, today: IsoDate): IsoDate[] {
  if (daysBetween(today, date) >= RUNWAY_DAYS) return [];
  return Array.from({ length: RUNWAY_DAYS }, (_, index) => addDays(date, index - RUNWAY_DAYS + 1));
}

const MINOR_WORDS = new Set(["a", "as", "o", "os", "e", "de", "da", "das", "do", "dos", "em", "para"]);

export function suggestCode(name: string, takenCodes: string[]) {
  const words = name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((word) => word && !MINOR_WORDS.has(word.toLowerCase()));
  const [first = "", ...others] = words;
  const candidates = [
    first.slice(0, 3),
    ...others.map((word) => first.slice(0, 2) + word.slice(0, 1)),
    ...others.map((word) => first.slice(0, 1) + word.slice(0, 2)),
    words.join("").slice(0, 3),
  ].filter((code) => code.length === 3);
  return candidates.find((code) => !takenCodes.includes(code)) ?? candidates[0] ?? "";
}

export function suggestHue(takenHues: CourseHue[]) {
  const hues = Object.keys(HUES) as CourseHue[];
  const uses = (hue: CourseHue) => takenHues.filter((taken) => taken === hue).length;
  return hues.reduce((best, hue) => (uses(hue) < uses(best) ? hue : best));
}

export function describeSchedule({ weekday, startMinute, endMinute }: ClassTime) {
  const day = WEEKDAYS.find((candidate) => candidate.weekday === weekday)!.label;
  return `${day}, das ${formatTime(startMinute)} às ${formatTime(endMinute)}`;
}

type TodoSummary = Pick<AcademicTodo, "course" | "startMinute" | "endMinute" | "details">;

export function describeTodo(
  { course, startMinute, endMinute, details }: TodoSummary,
  { withStart }: { withStart: boolean },
) {
  const start = withStart && startMinute !== null && formatTime(startMinute);
  const end = endMinute !== null && formatTime(endMinute);
  const time = start ? (end ? `Das ${start} às ${end}` : `Às ${start}`) : end && `Até ${end}`;
  return [time, course?.name ?? "Geral", details?.replace(/\.$/, "")].filter(Boolean).join(". ");
}

const gradeFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
export const formatGrade = (grade: number) => gradeFormat.format(grade);

export function parseGrade(text: string) {
  if (!/^\d{1,2}([.,]\d{1,2})?$/.test(text)) return null;
  const grade = Number(text.replace(",", "."));
  return grade <= 10 ? grade : null;
}

const FEW_ABSENCES_LEFT = 2;
const plural = (total: number, singular: string) => `${total} ${singular}${total === 1 ? "" : "s"}`;

export function summarizeAbsences(used: number, limit: number | null) {
  if (limit === null) {
    return { title: used === 0 ? "Nenhuma falta" : plural(used, "falta"), detail: "Sem limite informado", tone: null };
  }
  const left = limit - used;
  const detail = `Usadas ${used} de ${limit}`;
  if (left < 0) return { title: `${plural(-left, "falta")} acima do limite`, detail, tone: "danger" as const };
  if (left === 0) return { title: "Nenhuma falta restante", detail: `${detail}. No limite`, tone: "danger" as const };
  const title = `${plural(left, "falta")} ${left === 1 ? "restante" : "restantes"}`;
  return left <= FEW_ABSENCES_LEFT
    ? { title, detail: `${detail}. Perto do limite`, tone: "warning" as const }
    : { title, detail, tone: null };
}
