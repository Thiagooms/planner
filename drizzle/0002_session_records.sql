CREATE TYPE "professional"."graded_activity_kind" AS ENUM('exam', 'makeup_exam', 'recovery', 'activity');--> statement-breakpoint
CREATE TYPE "professional"."graded_activity_status" AS ENUM('pending', 'delivered');--> statement-breakpoint
CREATE TYPE "professional"."record_outcome" AS ENUM('completed', 'missed');--> statement-breakpoint
CREATE TABLE "professional"."graded_activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"kind" "professional"."graded_activity_kind" NOT NULL,
	"status" "professional"."graded_activity_status" NOT NULL,
	"support_score" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "professional"."session_records" (
	"session_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"outcome" "professional"."record_outcome" NOT NULL,
	"worked_content" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_records_session_user_key" UNIQUE("session_id","user_id"),
	CONSTRAINT "session_records_missed_check" CHECK ("professional"."session_records"."outcome" <> 'missed' or "professional"."session_records"."worked_content" is null)
);
--> statement-breakpoint
ALTER TABLE "professional"."session_participants" ADD COLUMN "absent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "professional"."graded_activities" ADD CONSTRAINT "graded_activities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."graded_activities" ADD CONSTRAINT "graded_activities_record_fk" FOREIGN KEY ("session_id","user_id") REFERENCES "professional"."session_records"("session_id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."graded_activities" ADD CONSTRAINT "graded_activities_participant_fk" FOREIGN KEY ("session_id","student_id") REFERENCES "professional"."session_participants"("session_id","student_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."session_records" ADD CONSTRAINT "session_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."session_records" ADD CONSTRAINT "session_records_session_fk" FOREIGN KEY ("session_id","user_id") REFERENCES "professional"."tutoring_sessions"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "graded_activities_session_idx" ON "professional"."graded_activities" USING btree ("session_id","student_id");