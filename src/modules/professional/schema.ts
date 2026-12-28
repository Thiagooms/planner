import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  pgSchema,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "@/modules/identity/schema";
import { defineNotes, defineTodos } from "@/modules/notebook/tables";

export const professionalSchema = pgSchema("professional");

export const sessionKind = professionalSchema.enum("session_kind", [
  "fixed_support",
  "continuous_review",
  "makeup",
  "extra_help",
]);

export const sessionStatus = professionalSchema.enum("session_status", ["scheduled", "cancelled"]);

export const recordOutcome = professionalSchema.enum("record_outcome", ["completed", "missed"]);

export const gradedActivityKind = professionalSchema.enum("graded_activity_kind", [
  "exam",
  "makeup_exam",
  "recovery",
  "activity",
]);

export const gradedActivityStatus = professionalSchema.enum("graded_activity_status", ["pending", "delivered"]);

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const userId = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const availabilityWindows = professionalSchema.table(
  "availability_windows",
  {
    userId: userId(),
    weekday: smallint("weekday").notNull(),
    startHour: smallint("start_hour").notNull(),
    endHour: smallint("end_hour").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.weekday] }),
    check("availability_windows_weekday_check", sql`${table.weekday} between 0 and 6`),
    check(
      "availability_windows_hours_check",
      sql`${table.startHour} >= 0 and ${table.endHour} <= 24 and ${table.startHour} < ${table.endHour}`,
    ),
  ],
);

export const blockedPeriods = professionalSchema.table(
  "blocked_periods",
  {
    id: id(),
    userId: userId(),
    date: date("date", { mode: "string" }).notNull(),
    startHour: smallint("start_hour").notNull(),
    endHour: smallint("end_hour").notNull(),
    reason: text("reason"),
    createdAt: createdAt(),
  },
  (table) => [
    index("blocked_periods_user_date_idx").on(table.userId, table.date),
    check(
      "blocked_periods_hours_check",
      sql`${table.startHour} >= 0 and ${table.endHour} <= 24 and ${table.startHour} < ${table.endHour}`,
    ),
  ],
);

export const students = professionalSchema.table(
  "students",
  {
    id: id(),
    userId: userId(),
    fullName: text("full_name").notNull(),
    englishLevel: text("english_level"),
    originClass: text("origin_class"),
    createdAt: createdAt(),
  },
  (table) => [unique("students_id_user_key").on(table.id, table.userId), index("students_user_idx").on(table.userId)],
);

export const tutoringSeries = professionalSchema.table(
  "tutoring_series",
  {
    id: id(),
    userId: userId(),
    kind: sessionKind("kind").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    hour: smallint("hour").notNull(),
    intervalWeeks: smallint("interval_weeks").notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique("tutoring_series_id_user_key").on(table.id, table.userId),
    index("tutoring_series_user_idx").on(table.userId),
    check("tutoring_series_hour_check", sql`${table.hour} between 0 and 23`),
    check("tutoring_series_interval_check", sql`${table.intervalWeeks} in (1, 2)`),
    check("tutoring_series_end_check", sql`${table.endDate} >= ${table.startDate} - 1`),
  ],
);

export const seriesParticipants = professionalSchema.table(
  "series_participants",
  {
    seriesId: uuid("series_id").notNull(),
    studentId: uuid("student_id").notNull(),
    userId: userId(),
  },
  (table) => [
    primaryKey({ columns: [table.seriesId, table.studentId] }),
    index("series_participants_student_idx").on(table.studentId),
    foreignKey({
      name: "series_participants_series_fk",
      columns: [table.seriesId, table.userId],
      foreignColumns: [tutoringSeries.id, tutoringSeries.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "series_participants_student_fk",
      columns: [table.studentId, table.userId],
      foreignColumns: [students.id, students.userId],
    }).onDelete("cascade"),
  ],
);

export const tutoringSessions = professionalSchema.table(
  "tutoring_sessions",
  {
    id: id(),
    userId: userId(),
    seriesId: uuid("series_id"),
    seriesDate: date("series_date", { mode: "string" }),
    date: date("date", { mode: "string" }).notNull(),
    hour: smallint("hour").notNull(),
    kind: sessionKind("kind").notNull(),
    status: sessionStatus("status").notNull().default("scheduled"),
    content: text("content"),
    description: text("description"),
    createdAt: createdAt(),
  },
  (table) => [
    unique("tutoring_sessions_id_user_key").on(table.id, table.userId),
    unique("tutoring_sessions_occurrence_key").on(table.seriesId, table.seriesDate),
    uniqueIndex("tutoring_sessions_slot_key")
      .on(table.userId, table.date, table.hour)
      .where(sql`${table.status} <> 'cancelled'`),
    index("tutoring_sessions_user_date_idx").on(table.userId, table.date),
    check("tutoring_sessions_hour_check", sql`${table.hour} between 0 and 23`),
    check(
      "tutoring_sessions_occurrence_check",
      sql`(${table.seriesId} is null) = (${table.seriesDate} is null)`,
    ),
    foreignKey({
      name: "tutoring_sessions_series_fk",
      columns: [table.seriesId, table.userId],
      foreignColumns: [tutoringSeries.id, tutoringSeries.userId],
    }).onDelete("cascade"),
  ],
);

export const sessionParticipants = professionalSchema.table(
  "session_participants",
  {
    sessionId: uuid("session_id").notNull(),
    studentId: uuid("student_id").notNull(),
    userId: userId(),
    absent: boolean("absent").notNull().default(false),
    skipsPlan: boolean("skips_plan").notNull().default(false),
  },
  (table) => [
    primaryKey({ columns: [table.sessionId, table.studentId] }),
    index("session_participants_student_idx").on(table.studentId),
    foreignKey({
      name: "session_participants_session_fk",
      columns: [table.sessionId, table.userId],
      foreignColumns: [tutoringSessions.id, tutoringSessions.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "session_participants_student_fk",
      columns: [table.studentId, table.userId],
      foreignColumns: [students.id, students.userId],
    }).onDelete("cascade"),
  ],
);

export const sessionRecords = professionalSchema.table(
  "session_records",
  {
    sessionId: uuid("session_id").primaryKey(),
    userId: userId(),
    outcome: recordOutcome("outcome").notNull(),
    workedContent: text("worked_content"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (table) => [
    unique("session_records_session_user_key").on(table.sessionId, table.userId),
    check(
      "session_records_missed_check",
      sql`${table.outcome} <> 'missed' or ${table.workedContent} is null`,
    ),
    foreignKey({
      name: "session_records_session_fk",
      columns: [table.sessionId, table.userId],
      foreignColumns: [tutoringSessions.id, tutoringSessions.userId],
    }).onDelete("cascade"),
  ],
);

export const gradedActivities = professionalSchema.table(
  "graded_activities",
  {
    id: id(),
    userId: userId(),
    sessionId: uuid("session_id").notNull(),
    studentId: uuid("student_id").notNull(),
    kind: gradedActivityKind("kind").notNull(),
    status: gradedActivityStatus("status").notNull(),
    supportScore: text("support_score"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (table) => [
    index("graded_activities_session_idx").on(table.sessionId, table.studentId),
    foreignKey({
      name: "graded_activities_record_fk",
      columns: [table.sessionId, table.userId],
      foreignColumns: [sessionRecords.sessionId, sessionRecords.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "graded_activities_participant_fk",
      columns: [table.sessionId, table.studentId],
      foreignColumns: [sessionParticipants.sessionId, sessionParticipants.studentId],
    }).onDelete("cascade"),
  ],
);

export const sessionMaterials = professionalSchema.table(
  "session_materials",
  {
    id: id(),
    userId: userId(),
    sessionId: uuid("session_id").notNull(),
    label: text("label").notNull(),
    url: text("url"),
    isReady: boolean("is_ready").notNull().default(false),
    createdAt: createdAt(),
  },
  (table) => [
    index("session_materials_session_idx").on(table.sessionId),
    check("session_materials_url_check", sql`${table.url} ~* '^https?://'`),
    foreignKey({
      name: "session_materials_session_fk",
      columns: [table.sessionId, table.userId],
      foreignColumns: [tutoringSessions.id, tutoringSessions.userId],
    }).onDelete("cascade"),
  ],
);

export const studentPlans = professionalSchema.table(
  "student_plans",
  {
    studentId: uuid("student_id").primaryKey(),
    userId: userId(),
    startedOn: date("started_on", { mode: "string" }).notNull(),
  },
  (table) => [
    unique("student_plans_student_user_key").on(table.studentId, table.userId),
    foreignKey({
      name: "student_plans_student_fk",
      columns: [table.studentId, table.userId],
      foreignColumns: [students.id, students.userId],
    }).onDelete("cascade"),
  ],
);

export const planTopics = professionalSchema.table(
  "plan_topics",
  {
    id: id(),
    userId: userId(),
    studentId: uuid("student_id").notNull(),
    position: smallint("position").notNull(),
    title: text("title").notNull(),
    completedSessionId: uuid("completed_session_id"),
    createdAt: createdAt(),
  },
  (table) => [
    index("plan_topics_student_idx").on(table.studentId, table.position),
    unique("plan_topics_completed_key").on(table.completedSessionId, table.studentId),
    foreignKey({
      name: "plan_topics_plan_fk",
      columns: [table.studentId, table.userId],
      foreignColumns: [studentPlans.studentId, studentPlans.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "plan_topics_record_fk",
      columns: [table.completedSessionId, table.userId],
      foreignColumns: [sessionRecords.sessionId, sessionRecords.userId],
    }),
  ],
);

export const todos = defineTodos(professionalSchema);
export const notes = defineNotes(professionalSchema);
