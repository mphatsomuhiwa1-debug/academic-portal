
import { and, desc, eq } from "drizzle-orm";

import { db } from "../../db/client.js";
import {
  studyPlans,
  studyTasks,
} from "../../db/schema.js";

import type {
  CreateStudyPlanInput,
  UpdateStudyPlanInput,
  CreateStudyTaskInput,
  UpdateStudyTaskInput,
} from "./study-planning.schemas.js";

// ==========================================
// STUDY PLAN OPERATIONS
// ==========================================

export async function createStudyPlan(
  userId: string,
  input: CreateStudyPlanInput,
) {
  const [plan] = await db
    .insert(studyPlans)
    .values({
      userId,
      title: input.title,
      description: input.description ?? null,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
    })
    .returning();

  return plan;
}

export async function getStudentStudyPlans(userId: string) {
  return db
    .select()
    .from(studyPlans)
    .where(eq(studyPlans.userId, userId))
    .orderBy(desc(studyPlans.createdAt));
}

export async function getStudentStudyPlan(
  userId: string,
  planId: string,
) {
  const [plan] = await db
    .select()
    .from(studyPlans)
    .where(
      and(
        eq(studyPlans.id, planId),
        eq(studyPlans.userId, userId),
      ),
    )
    .limit(1);

  return plan ?? null;
}

export async function updateStudyPlan(
  userId: string,
  planId: string,
  input: UpdateStudyPlanInput,
) {
  const existing = await getStudentStudyPlan(userId, planId);

  if (!existing) {
    return null;
  }

  const nextStartDate =
    input.startDate === undefined
      ? existing.startDate
      : input.startDate;

  const nextEndDate =
    input.endDate === undefined
      ? existing.endDate
      : input.endDate;

  if (
    nextStartDate &&
    nextEndDate &&
    nextStartDate > nextEndDate
  ) {
    throw new Error("INVALID_PLAN_DATES");
  }

  const [updatedPlan] = await db
    .update(studyPlans)
    .set({
      ...input,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(studyPlans.id, planId),
        eq(studyPlans.userId, userId),
      ),
    )
    .returning();

  return updatedPlan ?? null;
}

export async function deleteStudyPlan(
  userId: string,
  planId: string,
) {
  const [deletedPlan] = await db
    .delete(studyPlans)
    .where(
      and(
        eq(studyPlans.id, planId),
        eq(studyPlans.userId, userId),
      ),
    )
    .returning({
      id: studyPlans.id,
    });

  return deletedPlan ?? null;
}

// ==========================================
// STUDY TASK OPERATIONS
// ==========================================

export async function createStudyTask(
  userId: string,
  planId: string,
  input: CreateStudyTaskInput,
) {
  // Confirm that the study plan belongs to this student.
  const plan = await getStudentStudyPlan(userId, planId);

  if (!plan) {
    return null;
  }

  const [task] = await db
    .insert(studyTasks)
    .values({
      studyPlanId: planId,
      title: input.title,
      description: input.description ?? null,
      moduleId: input.moduleId ?? null,
      priority: input.priority,
      estimatedDurationMinutes:
        input.estimatedDurationMinutes ?? null,
      dueAt: input.dueAt ? new Date(input.dueAt) : null,
    })
    .returning();

  return task;
}

export async function getStudyTasks(
  userId: string,
  planId: string,
) {
  // Confirm ownership before returning tasks.
  const plan = await getStudentStudyPlan(userId, planId);

  if (!plan) {
    return null;
  }

  return db
    .select()
    .from(studyTasks)
    .where(eq(studyTasks.studyPlanId, planId))
    .orderBy(desc(studyTasks.createdAt));
}

export async function getStudyTask(
  userId: string,
  taskId: string,
) {
  const [result] = await db
    .select({
      task: studyTasks,
    })
    .from(studyTasks)
    .innerJoin(
      studyPlans,
      eq(studyTasks.studyPlanId, studyPlans.id),
    )
    .where(
      and(
        eq(studyTasks.id, taskId),
        eq(studyPlans.userId, userId),
      ),
    )
    .limit(1);

  return result?.task ?? null;
}

export async function updateStudyTask(
  userId: string,
  taskId: string,
  input: UpdateStudyTaskInput,
) {
  // Confirm that this task belongs to the student.
  const existingTask = await getStudyTask(userId, taskId);

  if (!existingTask) {
    return null;
  }

  const updateValues: Partial<
    typeof studyTasks.$inferInsert
  > = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) {
    updateValues.title = input.title;
  }

  if (input.description !== undefined) {
    updateValues.description = input.description;
  }

  if (input.moduleId !== undefined) {
    updateValues.moduleId = input.moduleId;
  }

  if (input.priority !== undefined) {
    updateValues.priority = input.priority;
  }

  if (input.status !== undefined) {
    updateValues.status = input.status;
  }

  if (input.estimatedDurationMinutes !== undefined) {
    updateValues.estimatedDurationMinutes =
      input.estimatedDurationMinutes;
  }

  if (input.dueAt !== undefined) {
    updateValues.dueAt = input.dueAt
      ? new Date(input.dueAt)
      : null;
  }

  const [updatedTask] = await db
    .update(studyTasks)
    .set(updateValues)
    .where(eq(studyTasks.id, taskId))
    .returning();

  return updatedTask ?? null;
}

export async function deleteStudyTask(
  userId: string,
  taskId: string,
) {
  // Confirm ownership before deletion.
  const existingTask = await getStudyTask(userId, taskId);

  if (!existingTask) {
    return false;
  }

  await db
    .delete(studyTasks)
    .where(eq(studyTasks.id, taskId));

  return true;
}
