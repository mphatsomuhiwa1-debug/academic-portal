import { and, asc, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import {
  institutions,
  programmes,
  academicYears,
  academicPeriods,
  users,
  modules,
  programmeModules,
} from "../../db/schema.js";

import {
  studentAcademicRecords,
} from "../../db/schema.js";

import type { UpdateAcademicRecordInput } from "./academic.schemas.js";


// 1. Retrieve all active institutions.
export async function getInstitutions() {
  return db
    .select({
      id: institutions.id,
      name: institutions.name,
      shortName: institutions.shortName,
      institutionType: institutions.institutionType,
      countryCode: institutions.countryCode,
    })
    .from(institutions)
    .where(eq(institutions.isActive, true))
    .orderBy(asc(institutions.name));
}

// 2. Retrieve active programmes offered by an institution.
export async function getInstitutionProgrammes(
  institutionId: string
) {
  return db
    .select({
      id: programmes.id,
      name: programmes.name,
      code: programmes.code,
      qualification: programmes.qualification,
      durationYears: programmes.durationYears,
    })
    .from(programmes)
    .where(
      and(
        eq(programmes.institutionId, institutionId),
        eq(programmes.isActive, true)
      )
    )
    .orderBy(asc(programmes.name));
}

// 3. Retrieve periods in the institution's current academic year.
export async function getInstitutionAcademicPeriods(
  institutionId: string
) {
  return db
    .select({
      academicYearId: academicYears.id,
      academicYearName: academicYears.name,

      id: academicPeriods.id,
      name: academicPeriods.name,
      periodType: academicPeriods.periodType,
      sequence: academicPeriods.sequence,
      startDate: academicPeriods.startDate,
      endDate: academicPeriods.endDate,
      isCurrent: academicPeriods.isCurrent,
    })
    .from(academicPeriods)
    .innerJoin(
      academicYears,
      eq(academicPeriods.academicYearId, academicYears.id)
    )
    .where(
      and(
        eq(academicYears.institutionId, institutionId),
        eq(academicYears.isCurrent, true)
      )
    )
    .orderBy(asc(academicPeriods.sequence));
}


export async function getStudentAcademicRecord(userId: string) {
  const [record] = await db
    .select({
      id: studentAcademicRecords.id,
      programmeId: studentAcademicRecords.programmeId,
      programmeName: programmes.name,
      yearOfStudy: studentAcademicRecords.yearOfStudy,
      academicPeriodId: studentAcademicRecords.academicPeriodId,
      academicPeriodName: academicPeriods.name,
      academicYearName: academicYears.name,
      createdAt: studentAcademicRecords.createdAt,
      updatedAt: studentAcademicRecords.updatedAt,
    })
    .from(studentAcademicRecords)
    .innerJoin(
      programmes,
      eq(studentAcademicRecords.programmeId, programmes.id)
    )
    .innerJoin(
      academicPeriods,
      eq(studentAcademicRecords.academicPeriodId, academicPeriods.id)
    )
    .innerJoin(
      academicYears,
      eq(academicPeriods.academicYearId, academicYears.id)
    )
    .where(
      and(
        eq(studentAcademicRecords.userId, userId),
        eq(studentAcademicRecords.isCurrent, true)
      )
    )
    .limit(1);

  return record ?? null;
}

export async function updateStudentAcademicRecord(
  userId: string,
  input: UpdateAcademicRecordInput
) {
  return db.transaction(async (tx) => {
    // Lock this student's user row.
    // Other academic updates for this student must wait.
    const [student] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for("update");

    if (!student) {
      throw new Error("STUDENT_NOT_FOUND");
    }

    // 1. Confirm that the selected programme exists and is active.
    const [programme] = await tx
      .select({
        id: programmes.id,
        institutionId: programmes.institutionId,
        durationYears: programmes.durationYears,
      })
      .from(programmes)
      .where(
        and(
          eq(programmes.id, input.programmeId),
          eq(programmes.isActive, true)
        )
      )
      .limit(1);

    if (!programme) {
      throw new Error("PROGRAMME_NOT_FOUND");
    }

    // 2. Make sure the selected year is valid for the programme.
    if (input.yearOfStudy > programme.durationYears) {
      throw new Error("INVALID_YEAR_OF_STUDY");
    }

    // 3. Confirm that the selected period belongs to the
    // programme's institution and its current academic year.
    const [period] = await tx
      .select({
        id: academicPeriods.id,
      })
      .from(academicPeriods)
      .innerJoin(
        academicYears,
        eq(academicPeriods.academicYearId, academicYears.id)
      )
      .where(
        and(
          eq(academicPeriods.id, input.academicPeriodId),
          eq(academicYears.institutionId, programme.institutionId),
          eq(academicYears.isCurrent, true),
          eq(academicPeriods.isCurrent, true)
        )
      )
      .limit(1);

    if (!period) {
      throw new Error("INVALID_ACADEMIC_PERIOD");
    }

    // 4. Mark the previous current record as historical.
    await tx
      .update(studentAcademicRecords)
      .set({
        isCurrent: false,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(studentAcademicRecords.userId, userId),
          eq(studentAcademicRecords.isCurrent, true)
        )
      );

    // 5. Create the new current academic record.
    const [newRecord] = await tx
      .insert(studentAcademicRecords)
      .values({
        userId,
        programmeId: programme.id,
        yearOfStudy: input.yearOfStudy,
        academicPeriodId: period.id,
        isCurrent: true,
      })
      .returning();

    return newRecord;
  });
}

export async function getMyProgrammeModules(userId: string) {
  const [academicRecord] = await db
    .select({
      programmeId: studentAcademicRecords.programmeId,
      yearOfStudy: studentAcademicRecords.yearOfStudy,
      periodSequence: academicPeriods.sequence,
    })
    .from(studentAcademicRecords)
    .innerJoin(
      academicPeriods,
      eq(studentAcademicRecords.academicPeriodId, academicPeriods.id)
    )
    .where(
      and(
        eq(studentAcademicRecords.userId, userId),
        eq(studentAcademicRecords.isCurrent, true)
      )
    )
    .limit(1);

  if (!academicRecord) {
    return [];
  }

  return db
    .select({
      id: modules.id,
      name: modules.name,
      code: modules.code,
      description: modules.description,
      creditHours: modules.creditHours,
      yearOfStudy: programmeModules.yearOfStudy,
      periodSequence: programmeModules.periodSequence,
      isCompulsory: programmeModules.isCompulsory,
    })
    .from(programmeModules)
    .innerJoin(
      modules,
      eq(programmeModules.moduleId, modules.id)
    )
    .where(
      and(
        eq(programmeModules.programmeId, academicRecord.programmeId),
        eq(programmeModules.yearOfStudy, academicRecord.yearOfStudy),
        eq(programmeModules.periodSequence, academicRecord.periodSequence),
        eq(modules.isActive, true)
      )
    )
    .orderBy(asc(modules.name));
}