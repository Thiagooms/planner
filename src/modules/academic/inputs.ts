import { z } from "zod";
import { isStorableDate } from "@/lib/calendar";
import { hasOverlap } from "./class-times";
import { assessmentKind, assessmentStatus, courseHue } from "./schema";

const isoDate = z.string().refine(isStorableDate, "Data inválida.");
const text = (maxLength: number) => z.string().trim().min(1).max(maxLength);
const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => value || null)
    .nullable()
    .default(null);
const minute = z.int().min(0).max(1439);

const startsBeforeEnd = ({ startsOn, endsOn }: { startsOn: string; endsOn: string }) => startsOn <= endsOn;
const INVALID_DATES = { message: "O fim não pode ser antes do início.", path: ["endsOn"] };

export const academicIdInput = z.uuid();

export const semesterInput = z
  .strictObject({ name: text(40), startsOn: isoDate, endsOn: isoDate })
  .refine(startsBeforeEnd, INVALID_DATES);

export const noClassPeriodInput = z
  .strictObject({ startsOn: isoDate, endsOn: isoDate, reason: optionalText(120) })
  .refine(startsBeforeEnd, INVALID_DATES);

export const courseInput = z.strictObject({
  name: text(120),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[\p{L}\d]{3}$/u, "Use três letras ou números."),
  professor: optionalText(120),
  room: optionalText(60),
  hue: z.enum(courseHue.enumValues),
  absenceLimit: z.int().min(1).max(200).nullable().default(null),
  schedules: z
    .array(
      z
        .strictObject({ weekday: z.int().min(0).max(6), startMinute: minute, endMinute: minute })
        .refine(({ startMinute, endMinute }) => startMinute < endMinute, "O fim precisa ser depois do início."),
    )
    .max(14)
    .refine((times) => !hasOverlap(times), "Dois horários da disciplina se cruzam.")
    .default([]),
});

const assessmentFields = z.strictObject({
  courseId: z.uuid(),
  kind: z.enum(assessmentKind.enumValues),
  title: text(120),
  date: isoDate,
  startMinute: minute.nullable(),
  weight: z.int().min(1).max(100).nullable(),
  status: z.enum(assessmentStatus.enumValues),
  grade: z.number().min(0).max(10).multipleOf(0.01).nullable(),
});

export const assessmentInput = assessmentFields.extend({
  startMinute: assessmentFields.shape.startMinute.default(null),
  weight: assessmentFields.shape.weight.default(null),
  status: assessmentFields.shape.status.default("pending"),
  grade: assessmentFields.shape.grade.default(null),
});

export const assessmentChangesInput = assessmentFields
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Informe pelo menos uma alteração.");

const studyBlockFields = z.strictObject({
  courseId: z.uuid(),
  assessmentId: z.uuid().nullable(),
  date: isoDate,
  startMinute: minute,
  endMinute: minute,
});

export const studyBlockInput = studyBlockFields
  .extend({ assessmentId: studyBlockFields.shape.assessmentId.default(null) })
  .refine(({ startMinute, endMinute }) => startMinute < endMinute, {
    message: "O fim precisa ser depois do início.",
    path: ["endMinute"],
  });

export const studyBlockChangesInput = studyBlockFields
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Informe pelo menos uma alteração.");

export const absenceInput = z.strictObject({ date: isoDate, classCount: z.int().min(1).max(10).default(1) });

const todoFields = z.strictObject({
  text: text(300),
  courseId: z.uuid().nullable(),
  dueOn: isoDate.nullable(),
  startMinute: minute.nullable(),
  endMinute: minute.nullable(),
  details: optionalText(500),
  isDone: z.boolean(),
});

export const todoInput = todoFields.extend({
  courseId: todoFields.shape.courseId.default(null),
  dueOn: todoFields.shape.dueOn.default(null),
  startMinute: todoFields.shape.startMinute.default(null),
  endMinute: todoFields.shape.endMinute.default(null),
  isDone: todoFields.shape.isDone.default(false),
});

export const todoChangesInput = todoFields
  .extend({ details: todoFields.shape.details.unwrap() })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Informe pelo menos uma alteração.");
