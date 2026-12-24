CREATE TABLE "modules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution_id" uuid NOT NULL,
	"name" varchar(200) NOT NULL,
	"code" varchar(50),
	"description" text,
	"credit_hours" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "modules_credit_hours_positive_check" CHECK ("modules"."credit_hours" IS NULL OR "modules"."credit_hours" > 0)
);
--> statement-breakpoint
ALTER TABLE "modules" ADD CONSTRAINT "modules_institution_id_institutions_id_fk" FOREIGN KEY ("institution_id") REFERENCES "public"."institutions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "modules_institution_code_unique" ON "modules" USING btree ("institution_id",lower("code")) WHERE "modules"."code" IS NOT NULL;