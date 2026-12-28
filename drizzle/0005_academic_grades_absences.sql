CREATE TABLE "academic"."absences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"date" date NOT NULL,
	"class_count" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "absences_course_date_key" UNIQUE("course_id","date"),
	CONSTRAINT "absences_class_count_check" CHECK ("academic"."absences"."class_count" between 1 and 10)
);
--> statement-breakpoint
ALTER TABLE "academic"."assessments" ADD COLUMN "grade" numeric(4, 2);--> statement-breakpoint
ALTER TABLE "academic"."courses" ADD COLUMN "absence_limit" smallint;--> statement-breakpoint
ALTER TABLE "academic"."absences" ADD CONSTRAINT "absences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."absences" ADD CONSTRAINT "absences_course_fk" FOREIGN KEY ("course_id","user_id") REFERENCES "academic"."courses"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."assessments" ADD CONSTRAINT "assessments_grade_check" CHECK ("academic"."assessments"."grade" between 0 and 10);--> statement-breakpoint
ALTER TABLE "academic"."assessments" ADD CONSTRAINT "assessments_graded_check" CHECK ("academic"."assessments"."grade" is null or "academic"."assessments"."status" = 'completed');--> statement-breakpoint
ALTER TABLE "academic"."courses" ADD CONSTRAINT "courses_absence_limit_check" CHECK ("academic"."courses"."absence_limit" between 1 and 200);