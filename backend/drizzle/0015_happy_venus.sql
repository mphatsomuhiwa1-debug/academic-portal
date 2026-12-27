CREATE TABLE "study_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	"start_date" date,
	"end_date" date,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_plans_status_check" CHECK ("study_plans"."status" IN ('active', 'completed', 'archived')),
	CONSTRAINT "study_plans_valid_dates_check" CHECK ("study_plans"."start_date" IS NULL OR "study_plans"."end_date" IS NULL OR "study_plans"."start_date" <= "study_plans"."end_date")
);
--> statement-breakpoint
CREATE TABLE "study_schedule_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"study_task_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"status" varchar(20) DEFAULT 'scheduled' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_schedule_entries_valid_time_check" CHECK ("study_schedule_entries"."starts_at" < "study_schedule_entries"."ends_at"),
	CONSTRAINT "study_schedule_entries_status_check" CHECK ("study_schedule_entries"."status" IN ('scheduled', 'completed', 'cancelled'))
);
--> statement-breakpoint
CREATE TABLE "study_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"study_plan_id" uuid NOT NULL,
	"module_id" uuid,
	"title" varchar(200) NOT NULL,
	"description" text,
	"priority" varchar(20) DEFAULT 'medium' NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"estimated_duration_minutes" integer,
	"due_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_tasks_priority_check" CHECK ("study_tasks"."priority" IN ('low', 'medium', 'high')),
	CONSTRAINT "study_tasks_status_check" CHECK ("study_tasks"."status" IN ('pending', 'in_progress', 'completed', 'cancelled')),
	CONSTRAINT "study_tasks_duration_positive_check" CHECK ("study_tasks"."estimated_duration_minutes" IS NULL OR "study_tasks"."estimated_duration_minutes" > 0)
);
--> statement-breakpoint
ALTER TABLE "study_plans" ADD CONSTRAINT "study_plans_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_schedule_entries" ADD CONSTRAINT "study_schedule_entries_study_task_id_study_tasks_id_fk" FOREIGN KEY ("study_task_id") REFERENCES "public"."study_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_study_plan_id_study_plans_id_fk" FOREIGN KEY ("study_plan_id") REFERENCES "public"."study_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_tasks" ADD CONSTRAINT "study_tasks_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "study_plans_user_idx" ON "study_plans" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "study_plans_user_status_idx" ON "study_plans" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "study_schedule_entries_task_idx" ON "study_schedule_entries" USING btree ("study_task_id");--> statement-breakpoint
CREATE INDEX "study_schedule_entries_starts_at_idx" ON "study_schedule_entries" USING btree ("starts_at");--> statement-breakpoint
CREATE INDEX "study_tasks_plan_idx" ON "study_tasks" USING btree ("study_plan_id");--> statement-breakpoint
CREATE INDEX "study_tasks_module_idx" ON "study_tasks" USING btree ("module_id");--> statement-breakpoint
CREATE INDEX "study_tasks_plan_status_idx" ON "study_tasks" USING btree ("study_plan_id","status");