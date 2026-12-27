
import {
  and,
  asc,
  eq,
  gt,
  lt,
  ne,
  sql,
} from "drizzle-orm";

import { db } from "../../../db/client.js";

import {
  studyPlans,
  studyTasks,
  studyScheduleEntries,
} from "../../../db/schema.js";

import type {
  CreateScheduleEntryInput,
  UpdateScheduleEntryInput,
} from "./study-schedule.schemas.js";

class ScheduleConflictError extends Error {
  constructor() {
    super("SCHEDULE_CONFLICT");
    this.name = "ScheduleConflictError";
  }
}

async function lockStudentSchedule(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  userId: string,
) {
  await tx.execute(
    sql`SELECT pg_advisory_xact_lock(
      hashtextextended(${userId}, 0)
    )`,
  );
}

async function getOwnedTask(
  userId: string,
  planId: string,
  taskId: string,
) {
  const [task] = await db
    .select({
      id: studyTasks.id,
    })
    .from(studyTasks)
    .innerJoin(
      studyPlans,
      eq(studyTasks.studyPlanId, studyPlans.id),
    )
    .where(
      and(
        eq(studyTasks.id, taskId),
        eq(studyTasks.studyPlanId, planId),
        eq(studyPlans.userId, userId),
      ),
    )
    .limit(1);

  return task ?? null;
}

async function findScheduleConflict(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  userId: string,
  startsAt: Date,
  endsAt: Date,
  excludeScheduleId?: string,
) {
  const conditions = [
    eq(studyScheduleEntries.status, "scheduled"),
    lt(studyScheduleEntries.startsAt, endsAt),
    gt(studyScheduleEntries.endsAt, startsAt),
    eq(studyPlans.userId, userId),
  ];

  if (excludeScheduleId) {
    conditions.push(
      ne(studyScheduleEntries.id, excludeScheduleId),
    );
  }

  const [conflict] = await tx
    .select({
      id: studyScheduleEntries.id,
    })
    .from(studyScheduleEntries)
    .innerJoin(
      studyTasks,
      eq(
        studyScheduleEntries.studyTaskId,
        studyTasks.id,
      ),
    )
    .innerJoin(
      studyPlans,
      eq(studyTasks.studyPlanId, studyPlans.id),
    )
    .where(and(...conditions))
    .limit(1);

  return conflict ?? null;
}

// CREATE SCHEDULE ENTRY

export async function createScheduleEntry(
  userId: string,
  planId: string,
  taskId: string,
  input: CreateScheduleEntryInput,
) {
  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(input.endsAt);

  return db.transaction(async (tx) => {
    await lockStudentSchedule(tx, userId);

    const [task] = await tx
      .select({
        id: studyTasks.id,
      })
      .from(studyTasks)
      .innerJoin(
        studyPlans,
        eq(studyTasks.studyPlanId, studyPlans.id),
      )
      .where(
        and(
          eq(studyTasks.id, taskId),
          eq(studyTasks.studyPlanId, planId),
          eq(studyPlans.userId, userId),
        ),
      )
      .limit(1);

    if (!task) return null;

    const conflict = await findScheduleConflict(
      tx,
      userId,
      startsAt,
      endsAt,
    );

    if (conflict) {
      throw new ScheduleConflictError();
    }

    const [entry] = await tx
      .insert(studyScheduleEntries)
      .values({
        studyTaskId: taskId,
        startsAt,
        endsAt,
        status: "scheduled",
      })
      .returning();

    return entry;
  });
}

// GET TASK SCHEDULE ENTRIES

export async function getTaskScheduleEntries(
  userId: string,
  planId: string,
  taskId: string,
) {
  const task = await getOwnedTask(
    userId,
    planId,
    taskId,
  );

  if (!task) return null;

  return db
    .select()
    .from(studyScheduleEntries)
    .where(
      eq(studyScheduleEntries.studyTaskId, taskId),
    )
    .orderBy(asc(studyScheduleEntries.startsAt));
}

// GET ONE SCHEDULE ENTRY

export async function getScheduleEntry(
  userId: string,
  scheduleId: string,
) {
  const [entry] = await db
    .select({
      id: studyScheduleEntries.id,
      studyTaskId: studyScheduleEntries.studyTaskId,
      startsAt: studyScheduleEntries.startsAt,
      endsAt: studyScheduleEntries.endsAt,
      status: studyScheduleEntries.status,
      createdAt: studyScheduleEntries.createdAt,
      updatedAt: studyScheduleEntries.updatedAt,
    })
    .from(studyScheduleEntries)
    .innerJoin(
      studyTasks,
      eq(
        studyScheduleEntries.studyTaskId,
        studyTasks.id,
      ),
    )
    .innerJoin(
      studyPlans,
      eq(studyTasks.studyPlanId, studyPlans.id),
    )
    .where(
      and(
        eq(studyScheduleEntries.id, scheduleId),
        eq(studyPlans.userId, userId),
      ),
    )
    .limit(1);

  return entry ?? null;
}

// UPDATE SCHEDULE ENTRY

export async function updateScheduleEntry(
  userId: string,
  scheduleId: string,
  input: UpdateScheduleEntryInput,
) {
  return db.transaction(async (tx) => {
    await lockStudentSchedule(tx, userId);

    const [existing] = await tx
      .select({
        id: studyScheduleEntries.id,
        startsAt: studyScheduleEntries.startsAt,
        endsAt: studyScheduleEntries.endsAt,
        status: studyScheduleEntries.status,
      })
      .from(studyScheduleEntries)
      .innerJoin(
        studyTasks,
        eq(
          studyScheduleEntries.studyTaskId,
          studyTasks.id,
        ),
      )
      .innerJoin(
        studyPlans,
        eq(studyTasks.studyPlanId, studyPlans.id),
      )
      .where(
        and(
          eq(studyScheduleEntries.id, scheduleId),
          eq(studyPlans.userId, userId),
        ),
      )
      .limit(1);

    if (!existing) return null;

    const startsAt = input.startsAt
      ? new Date(input.startsAt)
      : existing.startsAt;

    const endsAt = input.endsAt
      ? new Date(input.endsAt)
      : existing.endsAt;

    if (startsAt.getTime() >= endsAt.getTime()) {
      throw new Error("INVALID_SCHEDULE_TIME");
    }

    const nextStatus = input.status ?? existing.status;

    if (nextStatus === "scheduled") {
      const conflict = await findScheduleConflict(
        tx,
        userId,
        startsAt,
        endsAt,
        scheduleId,
      );

      if (conflict) {
        throw new ScheduleConflictError();
      }
    }

    const [updated] = await tx
      .update(studyScheduleEntries)
      .set({
        startsAt,
        endsAt,
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(
        eq(studyScheduleEntries.id, scheduleId),
      )
      .returning();

    return updated ?? null;
  });
}

// DELETE SCHEDULE ENTRY

export async function deleteScheduleEntry(
  userId: string,
  scheduleId: string,
) {
  return db.transaction(async (tx) => {
    await lockStudentSchedule(tx, userId);

    const [existing] = await tx
      .select({
        id: studyScheduleEntries.id,
      })
      .from(studyScheduleEntries)
      .innerJoin(
        studyTasks,
        eq(
          studyScheduleEntries.studyTaskId,
          studyTasks.id,
        ),
      )
      .innerJoin(
        studyPlans,
        eq(studyTasks.studyPlanId, studyPlans.id),
      )
      .where(
        and(
          eq(studyScheduleEntries.id, scheduleId),
          eq(studyPlans.userId, userId),
        ),
      )
      .limit(1);

    if (!existing) return false;

    await tx
      .delete(studyScheduleEntries)
      .where(
        eq(studyScheduleEntries.id, scheduleId),
      );

    return true;
  });
}
