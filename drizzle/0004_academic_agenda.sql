CREATE TYPE "academic"."assessment_kind" AS ENUM('exam', 'assignment');--> statement-breakpoint
CREATE TYPE "academic"."assessment_status" AS ENUM('pending', 'completed');--> statement-breakpoint
CREATE TYPE "academic"."course_hue" AS ENUM('sky', 'moss', 'rose', 'plum', 'clay', 'indigo');--> statement-breakpoint
CREATE TABLE "academic"."assessments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"kind" "academic"."assessment_kind" NOT NULL,
	"title" text NOT NULL,
	"date" date NOT NULL,
	"start_minute" smallint,
	"weight" smallint,
	"status" "academic"."assessment_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assessments_minute_check" CHECK ("academic"."assessments"."start_minute" between 0 and 1439),
	CONSTRAINT "assessments_weight_check" CHECK ("academic"."assessments"."weight" between 1 and 100)
);
--> statement-breakpoint
CREATE TABLE "academic"."class_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"weekday" smallint NOT NULL,
	"start_minute" smallint NOT NULL,
	"end_minute" smallint NOT NULL,
	CONSTRAINT "class_schedules_weekday_check" CHECK ("academic"."class_schedules"."weekday" between 0 and 6),
	CONSTRAINT "class_schedules_minutes_check" CHECK ("academic"."class_schedules"."start_minute" >= 0 and "academic"."class_schedules"."end_minute" < 1440 and "academic"."class_schedules"."start_minute" < "academic"."class_schedules"."end_minute")
);
--> statement-breakpoint
CREATE TABLE "academic"."courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"semester_id" uuid NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"professor" text,
	"room" text,
	"hue" "academic"."course_hue" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "courses_semester_code_key" UNIQUE("semester_id","code"),
	CONSTRAINT "courses_id_user_key" UNIQUE("id","user_id")
);
--> statement-breakpoint
CREATE TABLE "academic"."no_class_periods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"semester_id" uuid NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"reason" text,
	CONSTRAINT "no_class_periods_dates_check" CHECK ("academic"."no_class_periods"."starts_on" <= "academic"."no_class_periods"."ends_on")
);
--> statement-breakpoint
CREATE TABLE "academic"."semesters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "semesters_id_user_key" UNIQUE("id","user_id"),
	CONSTRAINT "semesters_dates_check" CHECK ("academic"."semesters"."starts_on" <= "academic"."semesters"."ends_on")
);
--> statement-breakpoint
ALTER TABLE "academic"."assessments" ADD CONSTRAINT "assessments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."assessments" ADD CONSTRAINT "assessments_course_fk" FOREIGN KEY ("course_id","user_id") REFERENCES "academic"."courses"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."class_schedules" ADD CONSTRAINT "class_schedules_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."class_schedules" ADD CONSTRAINT "class_schedules_course_fk" FOREIGN KEY ("course_id","user_id") REFERENCES "academic"."courses"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."courses" ADD CONSTRAINT "courses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."courses" ADD CONSTRAINT "courses_semester_fk" FOREIGN KEY ("semester_id","user_id") REFERENCES "academic"."semesters"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."no_class_periods" ADD CONSTRAINT "no_class_periods_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."no_class_periods" ADD CONSTRAINT "no_class_periods_semester_fk" FOREIGN KEY ("semester_id","user_id") REFERENCES "academic"."semesters"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."semesters" ADD CONSTRAINT "semesters_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "assessments_user_date_idx" ON "academic"."assessments" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "assessments_course_idx" ON "academic"."assessments" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "class_schedules_course_idx" ON "academic"."class_schedules" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "no_class_periods_semester_idx" ON "academic"."no_class_periods" USING btree ("semester_id");--> statement-breakpoint
CREATE INDEX "semesters_user_idx" ON "academic"."semesters" USING btree ("user_id","starts_on");