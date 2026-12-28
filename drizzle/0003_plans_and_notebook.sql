CREATE TABLE "academic"."notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "academic"."todos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"text" text NOT NULL,
	"due_on" date,
	"is_done" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "professional"."notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "professional"."plan_topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"title" text NOT NULL,
	"completed_session_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plan_topics_completed_key" UNIQUE("completed_session_id","student_id")
);
--> statement-breakpoint
CREATE TABLE "professional"."session_materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"label" text NOT NULL,
	"url" text,
	"is_ready" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_materials_url_check" CHECK ("professional"."session_materials"."url" ~* '^https?://')
);
--> statement-breakpoint
CREATE TABLE "professional"."student_plans" (
	"student_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"started_on" date NOT NULL,
	CONSTRAINT "student_plans_student_user_key" UNIQUE("student_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "professional"."todos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"text" text NOT NULL,
	"due_on" date,
	"is_done" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "professional"."session_participants" ADD COLUMN "skips_plan" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "academic"."notes" ADD CONSTRAINT "notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "academic"."todos" ADD CONSTRAINT "todos_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."notes" ADD CONSTRAINT "notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."plan_topics" ADD CONSTRAINT "plan_topics_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."plan_topics" ADD CONSTRAINT "plan_topics_plan_fk" FOREIGN KEY ("student_id","user_id") REFERENCES "professional"."student_plans"("student_id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."plan_topics" ADD CONSTRAINT "plan_topics_record_fk" FOREIGN KEY ("completed_session_id","user_id") REFERENCES "professional"."session_records"("session_id","user_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."session_materials" ADD CONSTRAINT "session_materials_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."session_materials" ADD CONSTRAINT "session_materials_session_fk" FOREIGN KEY ("session_id","user_id") REFERENCES "professional"."tutoring_sessions"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."student_plans" ADD CONSTRAINT "student_plans_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."student_plans" ADD CONSTRAINT "student_plans_student_fk" FOREIGN KEY ("student_id","user_id") REFERENCES "professional"."students"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "professional"."todos" ADD CONSTRAINT "todos_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notes_user_idx" ON "academic"."notes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "todos_user_idx" ON "academic"."todos" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "notes_user_idx" ON "professional"."notes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "plan_topics_student_idx" ON "professional"."plan_topics" USING btree ("student_id","position");--> statement-breakpoint
CREATE INDEX "session_materials_session_idx" ON "professional"."session_materials" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "todos_user_idx" ON "professional"."todos" USING btree ("user_id");