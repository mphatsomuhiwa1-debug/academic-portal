CREATE TABLE "institutions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(200) NOT NULL,
	"short_name" varchar(50),
	"institution_type" varchar(30) NOT NULL,
	"country_code" varchar(2) NOT NULL,
	"website" text,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "institutions_type_check" CHECK ("institutions"."institution_type" IN ('university', 'college', 'technical_institute', 'other')),
	CONSTRAINT "institutions_country_code_check" CHECK ("institutions"."country_code" ~ '^[A-Z]{2}$')
);
--> statement-breakpoint
CREATE UNIQUE INDEX "institutions_name_country_unique" ON "institutions" USING btree (lower("name"),"country_code");