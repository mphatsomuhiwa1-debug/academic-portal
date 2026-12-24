CREATE TABLE "academic_periods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"academic_year_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"period_type" varchar(20) NOT NULL,
	"sequence" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"is_current" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "academic_periods_type_check" CHECK ("academic_periods"."period_type" IN ('semester', 'trimester', 'term', 'quarter', 'other')),
	CONSTRAINT "academic_periods_sequence_positive_check" CHECK ("academic_periods"."sequence" > 0),
	CONSTRAINT "academic_periods_valid_dates_check" CHECK ("academic_periods"."start_date" < "academic_periods"."end_date")
);
--> statement-breakpoint
ALTER TABLE "academic_periods" ADD CONSTRAINT "academic_periods_academic_year_id_academic_years_id_fk" FOREIGN KEY ("academic_year_id") REFERENCES "public"."academic_years"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "academic_periods_year_name_unique" ON "academic_periods" USING btree ("academic_year_id",lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "academic_periods_year_sequence_unique" ON "academic_periods" USING btree ("academic_year_id","sequence");--> statement-breakpoint
CREATE UNIQUE INDEX "academic_periods_one_current_per_year" ON "academic_periods" USING btree ("academic_year_id") WHERE "academic_periods"."is_current" = true;