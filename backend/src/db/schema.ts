import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  uniqueIndex,
  check,
  unique,
  integer,
  index,
  date,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    email: varchar("email", { length: 255 }).notNull(),

    passwordHash: text("password_hash"),

    emailVerifiedAt: timestamp("email_verified_at", {
      withTimezone: true,
    }),

    deletionRequestedAt: timestamp("deletion_requested_at", {
      withTimezone: true,
    }),

    accountStatus: varchar("account_status", {
      length: 20,
    }).notNull().default("active"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(
      sql`lower(${table.email})`
    ),

    check(
      "users_account_status_check",
      sql`${table.accountStatus} IN ('pending_verification', 'active', 'suspended', 'pending_deletion')`
    ),
  ]
);


export const profiles = pgTable("profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),

  firstName: varchar("first_name", { length: 100 }).notNull(),

  lastName: varchar("last_name", { length: 100 }).notNull(),

  displayName: varchar("display_name", { length: 150 }),

  avatarKey: text("avatar_key"),

  createdAt: timestamp("created_at", {
    withTimezone: true,
  }).notNull().defaultNow(),

  updatedAt: timestamp("updated_at", {
    withTimezone: true,
  }).notNull().defaultNow(),
});


export const authAccounts = pgTable(
  "auth_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    provider: varchar("provider", { length: 20 }).notNull(),

    providerUserId: varchar("provider_user_id", {
      length: 255,
    }).notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    unique().on(table.provider, table.providerUserId),

    check(
      "auth_accounts_provider_check",
      sql`${table.provider} IN ('email', 'google')`
    ),
  ]
);


export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    tokenHash: varchar("token_hash", { length: 255 })
      .notNull()
      .unique(),

    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }).notNull(),

    revokedAt: timestamp("revoked_at", {
      withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    lastUsedAt: timestamp("last_used_at", {
      withTimezone: true,
    }),
  }
);


export const emailVerificationTokens = pgTable(
  "email_verification_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    tokenHash: varchar("token_hash", { length: 64 })
      .notNull()
      .unique(),

    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }).notNull(),

    usedAt: timestamp("used_at", {
      withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  }
);


export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    tokenHash: varchar("token_hash", { length: 64 })
      .notNull()
      .unique(),

    expiresAt: timestamp("expires_at", {
      withTimezone: true,
    }).notNull(),

    usedAt: timestamp("used_at", {
      withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  }
);


export const institutions = pgTable(
  "institutions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    name: varchar("name", { length: 200 }).notNull(),

    shortName: varchar("short_name", { length: 50 }),

    institutionType: varchar("institution_type", {
      length: 30,
    }).notNull(),

    countryCode: varchar("country_code", {
      length: 2,
    }).notNull(),

    website: text("website"),

    description: text("description"),

    isActive: boolean("is_active").notNull().default(true),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("institutions_name_country_unique").on(
      sql`lower(${table.name})`,
      table.countryCode
    ),

    check(
      "institutions_type_check",
      sql`${table.institutionType} IN ('university', 'college', 'technical_institute', 'other')`
    ),

    check(
      "institutions_country_code_check",
      sql`${table.countryCode} ~ '^[A-Z]{2}$'`
    ),
  ]
);


export const programmes = pgTable(
  "programmes",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    institutionId: uuid("institution_id")
      .notNull()
      .references(() => institutions.id, {
        onDelete: "restrict",
      }),

    name: varchar("name", { length: 200 }).notNull(),

    code: varchar("code", { length: 50 }),

    qualification: varchar("qualification", {
      length: 100,
    }),

    durationYears: integer("duration_years").notNull(),

    isActive: boolean("is_active").notNull().default(true),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("programmes_institution_name_unique").on(
      table.institutionId,
      sql`lower(${table.name})`
    ),

    check(
      "programmes_duration_positive_check",
      sql`${table.durationYears} > 0`
    ),
  ]
);


export const academicYears = pgTable(
  "academic_years",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    institutionId: uuid("institution_id")
      .notNull()
      .references(() => institutions.id, {
        onDelete: "restrict",
      }),

    name: varchar("name", { length: 50 }).notNull(),

    startDate: date("start_date", {
      mode: "string",
    }).notNull(),

    endDate: date("end_date", {
      mode: "string",
    }).notNull(),

    isCurrent: boolean("is_current")
      .notNull()
      .default(false),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("academic_years_institution_name_unique").on(
      table.institutionId,
      table.name
    ),

    // An institution can have only one current academic year.
    uniqueIndex("academic_years_one_current_per_institution")
      .on(table.institutionId)
      .where(sql`${table.isCurrent} = true`),

    check(
      "academic_years_valid_dates_check",
      sql`${table.startDate} < ${table.endDate}`
    ),
  ]
);


export const academicPeriods = pgTable(
  "academic_periods",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    academicYearId: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id, {
        onDelete: "restrict",
      }),

    name: varchar("name", { length: 100 }).notNull(),

    periodType: varchar("period_type", {
      length: 20,
    }).notNull(),

    sequence: integer("sequence").notNull(),

    startDate: date("start_date", {
      mode: "string",
    }).notNull(),

    endDate: date("end_date", {
      mode: "string",
    }).notNull(),

    isCurrent: boolean("is_current")
      .notNull()
      .default(false),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("academic_periods_year_name_unique").on(
      table.academicYearId,
      sql`lower(${table.name})`
    ),

    uniqueIndex("academic_periods_year_sequence_unique").on(
      table.academicYearId,
      table.sequence
    ),

    // Only one current period per academic year.
    uniqueIndex("academic_periods_one_current_per_year")
      .on(table.academicYearId)
      .where(sql`${table.isCurrent} = true`),

    check(
      "academic_periods_type_check",
      sql`${table.periodType} IN ('semester', 'trimester', 'term', 'quarter', 'other')`
    ),

    check(
      "academic_periods_sequence_positive_check",
      sql`${table.sequence} > 0`
    ),

    check(
      "academic_periods_valid_dates_check",
      sql`${table.startDate} < ${table.endDate}`
    ),
  ]
);


export const modules = pgTable(
  "modules",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    institutionId: uuid("institution_id")
      .notNull()
      .references(() => institutions.id, {
        onDelete: "restrict",
      }),

    name: varchar("name", { length: 200 }).notNull(),

    code: varchar("code", { length: 50 }),

    description: text("description"),

    creditHours: integer("credit_hours"),

    isActive: boolean("is_active")
      .notNull()
      .default(true),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    // Module codes must be unique within an institution
    // when a code has been provided.
    uniqueIndex("modules_institution_code_unique")
      .on(
        table.institutionId,
        sql`lower(${table.code})`
      )
      .where(sql`${table.code} IS NOT NULL`),

    check(
      "modules_credit_hours_positive_check",
      sql`${table.creditHours} IS NULL OR ${table.creditHours} > 0`
    ),
  ]
);


export const programmeModules = pgTable(
  "programme_modules",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    programmeId: uuid("programme_id")
      .notNull()
      .references(() => programmes.id, { onDelete: "restrict" }),

    moduleId: uuid("module_id")
      .notNull()
      .references(() => modules.id, { onDelete: "restrict" }),

    yearOfStudy: integer("year_of_study").notNull(),

    periodSequence: integer("period_sequence").notNull(),

    isCompulsory: boolean("is_compulsory").notNull().default(true),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "programme_modules_year_check",
      sql`${table.yearOfStudy} > 0`
    ),

    check(
      "programme_modules_period_check",
      sql`${table.periodSequence} > 0`
    ),

    uniqueIndex("programme_modules_unique_assignment").on(
      table.programmeId,
      table.moduleId,
      table.yearOfStudy,
      table.periodSequence
    ),
  ]
);


export const studentAcademicRecords = pgTable(
  "student_academic_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),

    programmeId: uuid("programme_id")
      .notNull()
      .references(() => programmes.id, { onDelete: "restrict" }),

    yearOfStudy: integer("year_of_study").notNull(),

    academicPeriodId: uuid("academic_period_id")
      .notNull()
      .references(() => academicPeriods.id, { onDelete: "restrict" }),

    isCurrent: boolean("is_current").notNull().default(true),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "student_academic_records_year_check",
      sql`${table.yearOfStudy} > 0`
    ),

    uniqueIndex("student_one_current_academic_record")
      .on(table.userId)
      .where(sql`${table.isCurrent} = true`),
  ]
);



export const studyPlans = pgTable(
  "study_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    title: varchar("title", { length: 200 }).notNull(),

    description: text("description"),

    startDate: date("start_date", { mode: "string" }),

    endDate: date("end_date", { mode: "string" }),

    status: varchar("status", { length: 20 })
      .notNull()
      .default("active"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    index("study_plans_user_idx").on(table.userId),

    index("study_plans_user_status_idx").on(
      table.userId,
      table.status
    ),

    check(
      "study_plans_status_check",
      sql`${table.status} IN ('active', 'completed', 'archived')`
    ),

    check(
      "study_plans_valid_dates_check",
      sql`${table.startDate} IS NULL OR ${table.endDate} IS NULL OR ${table.startDate} <= ${table.endDate}`
    ),
  ]
);


export const studyTasks = pgTable(
  "study_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    studyPlanId: uuid("study_plan_id")
      .notNull()
      .references(() => studyPlans.id, { onDelete: "cascade" }),

    moduleId: uuid("module_id")
      .references(() => modules.id, { onDelete: "restrict" }),

    title: varchar("title", { length: 200 }).notNull(),

    description: text("description"),

    priority: varchar("priority", { length: 20 })
      .notNull()
      .default("medium"),

    status: varchar("status", { length: 20 })
      .notNull()
      .default("pending"),

    estimatedDurationMinutes: integer(
      "estimated_duration_minutes"
    ),

    dueAt: timestamp("due_at", {
      withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    index("study_tasks_plan_idx").on(table.studyPlanId),

    index("study_tasks_module_idx").on(table.moduleId),

    index("study_tasks_plan_status_idx").on(
      table.studyPlanId,
      table.status
    ),

    check(
      "study_tasks_priority_check",
      sql`${table.priority} IN ('low', 'medium', 'high')`
    ),

    check(
      "study_tasks_status_check",
      sql`${table.status} IN ('pending', 'in_progress', 'completed', 'cancelled')`
    ),

    check(
      "study_tasks_duration_positive_check",
      sql`${table.estimatedDurationMinutes} IS NULL OR ${table.estimatedDurationMinutes} > 0`
    ),
  ]
);


export const studyScheduleEntries = pgTable(
  "study_schedule_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    studyTaskId: uuid("study_task_id")
      .notNull()
      .references(() => studyTasks.id, { onDelete: "cascade" }),

    startsAt: timestamp("starts_at", {
      withTimezone: true,
    }).notNull(),

    endsAt: timestamp("ends_at", {
      withTimezone: true,
    }).notNull(),

    status: varchar("status", { length: 20 })
      .notNull()
      .default("scheduled"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    }).notNull().defaultNow(),
  },
  (table) => [
    index("study_schedule_entries_task_idx").on(
      table.studyTaskId
    ),

    index("study_schedule_entries_starts_at_idx").on(
      table.startsAt
    ),

    check(
      "study_schedule_entries_valid_time_check",
      sql`${table.startsAt} < ${table.endsAt}`
    ),

    check(
      "study_schedule_entries_status_check",
      sql`${table.status} IN ('scheduled', 'completed', 'cancelled')`
    ),
  ]
);
