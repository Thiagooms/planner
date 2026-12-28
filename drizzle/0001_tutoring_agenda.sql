CREATE TYPE "professional"."session_kind" AS ENUM('fixed_support', 'continuous_review', 'makeup', 'extra_help');--> statement-breakpoint
CREATE TYPE "professional"."session_status" AS ENUM('scheduled', 'cancelled');--> statement-breakpoint
CREATE TABLE "professional"."availability_windows" (
	"user_id" uuid NOT NULL,
	"weekday" smallint NOT NULL,
	"start_hour" smallint NOT NULL,
	"end_hour" smallint NOT NULL,
	CONSTRAINT "availability_windows_user_id_weekday_pk" PRIMARY KEY("user_id","weekday"),
	CONSTRAINT "availability_windows_weekday_check" CHECK ("professional"."availability_windows"."weekday" between 0 and 6),
	CONSTRAINT "availability_windows_hours_check" CHECK ("professional"."availability_windows"."start_hour" >= 0 and "professional"."availability_windows"."end_hour" <= 24 and "professional"."availability_windows"."start_hour" < "professional"."availability_windows"."end_hour")
);
--> statement-breakpoint
CREATE TABLE "professional"."blocked_periods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"start_hour" smallint NOT NULL,
	"end_hour" smallint NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blocked_periods_hours_check" CHECK ("professional"."blocked_periods"."start_hour" >= 0 and "professional"."blocked_periods"."end_hour" <= 24 and "professional"."blocked_periods"."start_hour" < "professional"."blocked_periods"."end_hour")
);
--> statement-breakpoint
CREATE TABLE "professional"."series_participants" (
	"series_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "series_participants_series_id_student_id_pk" PRIMARY KEY("series_id","student_id")
);
--> statement-breakpoint
CREATE TABLE "professional"."session_participants" (
	"session_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "session_participants_session_id_student_id_pk" PRIMARY KEY("session_id","student_id")
);
--> statement-breakpoint
CREATE TABLE "professional"."students" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"full_name" text NOT NULL,
	"english_level" text,
	"origin_class" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "students_id_user_key" UNIQUE("id","user_id")
);
--> statement-breakpoint
CREATE TABLE "professional"."tutoring_series" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "professional"."session_kind" NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"hour" smallint NOT NULL,
	"interval_weeks" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tutoring_series_id_user_key" UNIQUE("id","user_id"),
	CONSTRAINT "tutoring_series_hour_check" CHECK ("professional"."tutoring_series"."hour" between 0 and 23),
	CONSTRAINT "tutoring_series_interval_check" CHECK ("professional"."tutoring_series"."interval_weeks" in (1, 2)),
	CONSTRAINT "tutoring_series_end_check" CHECK ("professional"."tutoring_series"."end_date" >= "professional"."tutoring_series"."start_date" - 1)
);
--> statement-breakpoint
CREATE TABLE "professional"."tutoring_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"series_id" uuid,
	"series_date" date,
	"date" date NOT NULL,
	"hour" smallint NOT NULL,
	"kind" "professional"."session_kind" NOT NULL,
	"status" "professional"."session_status" DEFAULT 'scheduled' NOT NULL,
	"content" text,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tutoring_sessions_id_user_key" UNIQUE("id","user_id"),
	CONSTRAINT "tutoring_sessions_occurrence_key" UNIQUE("series_id","series_date"),
	CONSTRAINT "tutoring_sessions_hour_check" CHECK ("professional"."tutoring_sessions"."hour" between 0 and 23),
	CONSTRAINT "tutoring_sessions_occurrence_check" CHECK (("professional"."tutoring_sessions"."series_id" is null) = ("professional"."tutoring_sessions"."series_date" is null))
);
--> statement-breakpoint
ALTER TABLE "professional"."availability_windows" ADD CONSTRAINT "availability_windows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."blocked_periods" ADD CONSTRAINT "blocked_periods_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."series_participants" ADD CONSTRAINT "series_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."series_participants" ADD CONSTRAINT "series_participants_series_fk" FOREIGN KEY ("series_id","user_id") REFERENCES "professional"."tutoring_series"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."series_participants" ADD CONSTRAINT "series_participants_student_fk" FOREIGN KEY ("student_id","user_id") REFERENCES "professional"."students"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."session_participants" ADD CONSTRAINT "session_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."session_participants" ADD CONSTRAINT "session_participants_session_fk" FOREIGN KEY ("session_id","user_id") REFERENCES "professional"."tutoring_sessions"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."session_participants" ADD CONSTRAINT "session_participants_student_fk" FOREIGN KEY ("student_id","user_id") REFERENCES "professional"."students"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."students" ADD CONSTRAINT "students_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."tutoring_series" ADD CONSTRAINT "tutoring_series_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."tutoring_sessions" ADD CONSTRAINT "tutoring_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."tutoring_sessions" ADD CONSTRAINT "tutoring_sessions_series_fk" FOREIGN KEY ("series_id","user_id") REFERENCES "professional"."tutoring_series"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "blocked_periods_user_date_idx" ON "professional"."blocked_periods" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "series_participants_student_idx" ON "professional"."series_participants" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "session_participants_student_idx" ON "professional"."session_participants" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "students_user_idx" ON "professional"."students" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tutoring_series_user_idx" ON "professional"."tutoring_series" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tutoring_sessions_slot_key" ON "professional"."tutoring_sessions" USING btree ("user_id","date","hour") WHERE "professional"."tutoring_sessions"."status" <> 'cancelled';--> statement-breakpoint
CREATE INDEX "tutoring_sessions_user_date_idx" ON "professional"."tutoring_sessions" USING btree ("user_id","date");