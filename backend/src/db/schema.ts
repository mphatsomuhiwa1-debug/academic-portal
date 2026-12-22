
import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  uniqueIndex,
  check,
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
      sql`${table.accountStatus} IN ('active', 'suspended', 'pending_deletion')`
    ),
  ]
);
