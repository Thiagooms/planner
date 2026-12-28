import { sql } from "drizzle-orm";
import {
  check,
  date,
  foreignKey,
  index,
  pgSchema,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "@/modules/identity/schema";
import { defineNotes, defineTodos } from "@/modules/notebook/tables";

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
    createdAt: createdAt(),
  },
  (table) => [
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
    createdAt: createdAt(),
  },
  (table) => [
    index("assessments_user_date_idx").on(table.userId, table.date),
    index("assessments_course_idx").on(table.courseId),
    check("assessments_minute_check", sql`${table.startMinute} between 0 and 1439`),
    check("assessments_weight_check", sql`${table.weight} between 1 and 100`),
    foreignKey({
      name: "assessments_course_fk",
      columns: [table.courseId, table.userId],
      foreignColumns: [courses.id, courses.userId],
    }).onDelete("cascade"),
  ],
);

export const todos = defineTodos(academicSchema);
export const notes = defineNotes(academicSchema);
