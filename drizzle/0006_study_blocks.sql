ALTER TABLE "academic"."assessments" ADD CONSTRAINT "assessments_id_course_user_key" UNIQUE("id","course_id","user_id");--> statement-breakpoint
CREATE TABLE "academic"."study_blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"assessment_id" uuid,
	"date" date NOT NULL,
	"start_minute" smallint NOT NULL,
	"end_minute" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_blocks_minutes_check" CHECK ("academic"."study_blocks"."start_minute" >= 0 and "academic"."study_blocks"."end_minute" < 1440 and "academic"."study_blocks"."start_minute" < "academic"."study_blocks"."end_minute")
);
--> statement-breakpoint
ALTER TABLE "academic"."study_blocks" ADD CONSTRAINT "study_blocks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."study_blocks" ADD CONSTRAINT "study_blocks_course_fk" FOREIGN KEY ("course_id","user_id") REFERENCES "academic"."courses"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."study_blocks" ADD CONSTRAINT "study_blocks_assessment_fk" FOREIGN KEY ("assessment_id","course_id","user_id") REFERENCES "academic"."assessments"("id","course_id","user_id") ON DELETE no action ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "study_blocks_user_date_idx" ON "academic"."study_blocks" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "study_blocks_course_idx" ON "academic"."study_blocks" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "study_blocks_assessment_idx" ON "academic"."study_blocks" USING btree ("assessment_id");