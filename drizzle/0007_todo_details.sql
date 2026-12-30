ALTER TABLE "academic"."todos" ADD COLUMN "course_id" uuid;--> statement-breakpoint
ALTER TABLE "academic"."todos" ADD COLUMN "start_minute" smallint;--> statement-breakpoint
ALTER TABLE "academic"."todos" ADD COLUMN "end_minute" smallint;--> statement-breakpoint
ALTER TABLE "academic"."todos" ADD COLUMN "details" text;--> statement-breakpoint
ALTER TABLE "academic"."todos" ADD CONSTRAINT "todos_course_fk" FOREIGN KEY ("course_id","user_id") REFERENCES "academic"."courses"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "todos_course_idx" ON "academic"."todos" USING btree ("course_id");--> statement-breakpoint
ALTER TABLE "academic"."todos" ADD CONSTRAINT "todos_start_check" CHECK ("academic"."todos"."start_minute" is null or ("academic"."todos"."due_on" is not null and "academic"."todos"."start_minute" between 0 and 1439));--> statement-breakpoint
ALTER TABLE "academic"."todos" ADD CONSTRAINT "todos_end_check" CHECK ("academic"."todos"."end_minute" is null or ("academic"."todos"."start_minute" is not null and "academic"."todos"."end_minute" between "academic"."todos"."start_minute" + 1 and 1439));