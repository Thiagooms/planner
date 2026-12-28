import { z } from "zod";
import { isIsoDate, isStorableDate } from "@/lib/calendar";
import { gradedActivityKind, gradedActivityStatus, recordOutcome, sessionKind } from "./schema";

const isoDate = z.string().refine(isStorableDate, "Data inválida.");
const hour = z.int().min(0).max(23);
const endHour = z.int().min(1).max(24);
const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => value || null)
    .nullable()
    .optional();
const studentIds = z
  .array(z.uuid())
  .max(20)
  .transform((ids) => [...new Set(ids)]);

const hasValidHours = (period: { startHour: number; endHour: number }) => period.startHour < period.endHour;
const INVALID_HOURS = "O fim precisa ser depois do início.";

export const idInput = z.uuid();
export const dateInput = isoDate;
export const sessionRefInput = z.string().refine((value) => {
  const [id, date, ...rest] = value.split("_");
  return rest.length === 0 && z.uuid().safeParse(id).success && (date === undefined || isIsoDate(date));
}, "Monitoria inválida.");

export const studentInput = z.strictObject({
  fullName: z.string().trim().min(1).max(120),
  englishLevel: optionalText(40),
  originClass: optionalText(60),
});

const hasChanges = (changes: object) => Object.keys(changes).length > 0;
const NO_CHANGES = "Informe pelo menos uma alteração.";

export const studentChangesInput = studentInput.partial().refine(hasChanges, NO_CHANGES);

export const availabilityInput = z
  .array(z.strictObject({ weekday: z.int().min(0).max(6), startHour: hour, endHour }).refine(hasValidHours, INVALID_HOURS))
  .min(1)
  .refine((windows) => new Set(windows.map(({ weekday }) => weekday)).size === windows.length, "Dia da semana repetido.");

const blockPeriodFields = {
  date: isoDate,
  startHour: hour.default(0),
  endHour: endHour.default(24),
  reason: optionalText(120),
};

export const blockPeriodInput = z.strictObject(blockPeriodFields).refine(hasValidHours, INVALID_HOURS);

export const blockInput = z
  .strictObject({
    ...blockPeriodFields,
    confirmedRefs: z.array(sessionRefInput).max(24).default([]),
  })
  .refine(hasValidHours, INVALID_HOURS);

export const sessionInput = z.strictObject({
  date: isoDate,
  hour,
  kind: z.enum(sessionKind.enumValues),
  studentIds: studentIds.default([]),
  content: optionalText(500),
  description: optionalText(120),
});

export const sessionChangesInput = z
  .strictObject({
    date: isoDate,
    hour,
    kind: z.enum(sessionKind.enumValues),
    studentIds,
    content: optionalText(500),
    description: optionalText(120),
  })
  .partial()
  .refine(hasChanges, NO_CHANGES);

export const seriesInput = z
  .strictObject({
    kind: z.enum(["fixed_support", "continuous_review"]),
    startDate: isoDate,
    endDate: isoDate.nullable().default(null),
    hour,
    intervalWeeks: z.union([z.literal(1), z.literal(2)]).default(1),
    studentIds: studentIds.refine((ids) => ids.length > 0, "Escolha pelo menos um aluno."),
  })
  .refine(({ startDate, endDate }) => endDate === null || startDate <= endDate, "O fim precisa ser depois do início.");

export const seriesEndInput = z.strictObject({ fromDate: isoDate });

const topicTitle = z.string().trim().min(1).max(120);

export const topicsInput = z.strictObject({ titles: z.array(topicTitle).min(1).max(60) });

const topicPosition = z.int().min(1).max(100);

export const topicRestoreInput = z.strictObject({ studentId: z.uuid(), title: topicTitle, position: topicPosition });

export const topicChangesInput = z
  .strictObject({ title: topicTitle, position: topicPosition })
  .partial()
  .refine(hasChanges, NO_CHANGES);

export const pushInput = z.strictObject({ confirmedRefs: z.array(sessionRefInput).max(100).default([]) });

const webLink = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => !value || z.url({ protocol: /^https?$/ }).safeParse(value).success, {
    message: "Use um link que comece com http:// ou https://.",
  })
  .transform((value) => value || null)
  .nullable();

export const materialInput = z.strictObject({
  label: z.string().trim().min(1).max(200),
  url: webLink.default(null),
});

export const materialChangesInput = z
  .strictObject({ label: z.string().trim().min(1).max(200), url: webLink, isReady: z.boolean() })
  .partial()
  .refine(hasChanges, NO_CHANGES);

const gradedActivityFields = {
  kind: z.enum(gradedActivityKind.enumValues),
  status: z.enum(gradedActivityStatus.enumValues),
  supportScore: optionalText(40),
  notes: optionalText(500),
};

export const gradedActivityChangesInput = z
  .strictObject(gradedActivityFields)
  .partial()
  .refine(hasChanges, NO_CHANGES);

export const recordInput = z
  .strictObject({
    outcome: z.enum(recordOutcome.enumValues),
    workedContent: optionalText(500),
    notes: optionalText(2000),
    absentStudentIds: studentIds.default([]),
    completesPlan: z.boolean().default(true),
    activities: z
      .array(
        z
          .strictObject({ studentId: z.uuid(), ...gradedActivityFields })
          .transform(({ supportScore = null, notes = null, ...activity }) => ({ ...activity, supportScore, notes })),
      )
      .max(20)
      .default([]),
  })
  .refine(({ outcome, workedContent }) => outcome === "completed" || !workedContent, {
    path: ["workedContent"],
    message: "Uma falta não tem conteúdo trabalhado.",
  });
