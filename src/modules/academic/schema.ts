import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  numeric,
  pgSchema,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "@/modules/identity/schema";
import { defineNotes } from "@/modules/notebook/tables";

export const academicSchema = pgSchema("academic");

export const courseHue = academicSchema.enum("course_hue", ["sky", "moss", "rose", "plum", "clay", "indigo"]);
export const assessmentKind = academicSchema.enum("assessment_kind", ["exam", "assignment"]);
export const assessmentStatus = academicSchema.enum("assessment_status", ["pending", "completed"]);

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const userId = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const semesters = academicSchema.table(
  "semesters",
  {
    id: id(),
    userId: userId(),
    name: text("name").notNull(),
    startsOn: date("starts_on", { mode: "string" }).notNull(),
    endsOn: date("ends_on", { mode: "string" }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("semesters_user_idx").on(table.userId, table.startsOn),
    unique("semesters_id_user_key").on(table.id, table.userId),
    check("semesters_dates_check", sql`${table.startsOn} <= ${table.endsOn}`),
  ],
);

export const noClassPeriods = academicSchema.table(
  "no_class_periods",
  {
    id: id(),
    userId: userId(),
    semesterId: uuid("semester_id").notNull(),
    startsOn: date("starts_on", { mode: "string" }).notNull(),
    endsOn: date("ends_on", { mode: "string" }).notNull(),
    reason: text("reason"),
  },
  (table) => [
    index("no_class_periods_semester_idx").on(table.semesterId),
    check("no_class_periods_dates_check", sql`${table.startsOn} <= ${table.endsOn}`),
    foreignKey({
      name: "no_class_periods_semester_fk",
      columns: [table.semesterId, table.userId],
      foreignColumns: [semesters.id, semesters.userId],
    }).onDelete("cascade"),
  ],
);

export const courses = academicSchema.table(
  "courses",
  {
    id: id(),
    userId: userId(),
    semesterId: uuid("semester_id").notNull(),
    name: text("name").notNull(),
    code: text("code").notNull(),
    professor: text("professor"),
    room: text("room"),
    hue: courseHue("hue").notNull(),
    absenceLimit: smallint("absence_limit"),
    createdAt: createdAt(),
  },
  (table) => [
    check("courses_absence_limit_check", sql`${table.absenceLimit} between 1 and 200`),
    unique("courses_semester_code_key").on(table.semesterId, table.code),
    unique("courses_id_user_key").on(table.id, table.userId),
    foreignKey({
      name: "courses_semester_fk",
      columns: [table.semesterId, table.userId],
      foreignColumns: [semesters.id, semesters.userId],
    }).onDelete("cascade"),
  ],
);

export const classSchedules = academicSchema.table(
  "class_schedules",
  {
    id: id(),
    userId: userId(),
    courseId: uuid("course_id").notNull(),
    weekday: smallint("weekday").notNull(),
    startMinute: smallint("start_minute").notNull(),
    endMinute: smallint("end_minute").notNull(),
  },
  (table) => [
    index("class_schedules_course_idx").on(table.courseId),
    check("class_schedules_weekday_check", sql`${table.weekday} between 0 and 6`),
    check(
      "class_schedules_minutes_check",
      sql`${table.startMinute} >= 0 and ${table.endMinute} < 1440 and ${table.startMinute} < ${table.endMinute}`,
    ),
    foreignKey({
      name: "class_schedules_course_fk",
      columns: [table.courseId, table.userId],
      foreignColumns: [courses.id, courses.userId],
    }).onDelete("cascade"),
  ],
);

export const assessments = academicSchema.table(
  "assessments",
  {
    id: id(),
    userId: userId(),
    courseId: uuid("course_id").notNull(),
    kind: assessmentKind("kind").notNull(),
    title: text("title").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    startMinute: smallint("start_minute"),
    weight: smallint("weight"),
    status: assessmentStatus("status").notNull().default("pending"),
    grade: numeric("grade", { precision: 4, scale: 2, mode: "number" }),
    createdAt: createdAt(),
  },
  (table) => [
    unique("assessments_id_course_user_key").on(table.id, table.courseId, table.userId),
    index("assessments_user_date_idx").on(table.userId, table.date),
    index("assessments_course_idx").on(table.courseId),
    check("assessments_minute_check", sql`${table.startMinute} between 0 and 1439`),
    check("assessments_grade_check", sql`${table.grade} between 0 and 10`),
    check("assessments_graded_check", sql`${table.grade} is null or ${table.status} = 'completed'`),
    check("assessments_weight_check", sql`${table.weight} between 1 and 100`),
    foreignKey({
      name: "assessments_course_fk",
      columns: [table.courseId, table.userId],
      foreignColumns: [courses.id, courses.userId],
    }).onDelete("cascade"),
  ],
);

export const absences = academicSchema.table(
  "absences",
  {
    id: id(),
    userId: userId(),
    courseId: uuid("course_id").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    classCount: smallint("class_count").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique("absences_course_date_key").on(table.courseId, table.date),
    check("absences_class_count_check", sql`${table.classCount} between 1 and 10`),
    foreignKey({
      name: "absences_course_fk",
      columns: [table.courseId, table.userId],
      foreignColumns: [courses.id, courses.userId],
    }).onDelete("cascade"),
  ],
);

export const studyBlocks = academicSchema.table(
  "study_blocks",
  {
    id: id(),
    userId: userId(),
    courseId: uuid("course_id").notNull(),
    assessmentId: uuid("assessment_id"),
    date: date("date", { mode: "string" }).notNull(),
    startMinute: smallint("start_minute").notNull(),
    endMinute: smallint("end_minute").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index("study_blocks_user_date_idx").on(table.userId, table.date),
    index("study_blocks_course_idx").on(table.courseId),
    index("study_blocks_assessment_idx").on(table.assessmentId),
    check(
      "study_blocks_minutes_check",
      sql`${table.startMinute} >= 0 and ${table.endMinute} < 1440 and ${table.startMinute} < ${table.endMinute}`,
    ),
    foreignKey({
      name: "study_blocks_course_fk",
      columns: [table.courseId, table.userId],
      foreignColumns: [courses.id, courses.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "study_blocks_assessment_fk",
      columns: [table.assessmentId, table.courseId, table.userId],
      foreignColumns: [assessments.id, assessments.courseId, assessments.userId],
    }).onUpdate("cascade"),
  ],
);

export const todos = academicSchema.table(
  "todos",
  {
    id: id(),
    userId: userId(),
    courseId: uuid("course_id"),
    text: text("text").notNull(),
    dueOn: date("due_on", { mode: "string" }),
    startMinute: smallint("start_minute"),
    endMinute: smallint("end_minute"),
    details: text("details"),
    isDone: boolean("is_done").notNull().default(false),
    createdAt: createdAt(),
  },
  (table) => [
    index("todos_user_idx").on(table.userId),
    index("todos_course_idx").on(table.courseId),
    check(
      "todos_start_check",
      sql`${table.startMinute} is null or (${table.dueOn} is not null and ${table.startMinute} between 0 and 1439)`,
    ),
    check(
      "todos_end_check",
      sql`${table.endMinute} is null or (${table.startMinute} is not null and ${table.endMinute} between ${table.startMinute} + 1 and 1439)`,
    ),
    foreignKey({
      name: "todos_course_fk",
      columns: [table.courseId, table.userId],
      foreignColumns: [courses.id, courses.userId],
    }).onDelete("cascade"),
  ],
);

export const notes = defineNotes(academicSchema);
