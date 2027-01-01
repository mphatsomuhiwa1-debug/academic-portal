import "dotenv/config";

import { and, eq } from "drizzle-orm";
import { db, pool } from "./client.js";

import {
  institutions,
  programmes,
  academicYears,
  academicPeriods,
  modules,
  programmeModules,
} from "./schema.js";

function requireRecord<T>(
  record: T | undefined,
  name: string
): T {
  if (!record) {
    throw new Error(`Failed to create or retrieve ${name}`);
  }

  return record;
}

async function seedDatabase() {
  console.log("Starting Study Hub. development seed...");

  // 1. Create or retrieve the demonstration institution.
  let [institution] = await db
    .select()
    .from(institutions)
    .where(
      and(
        eq(institutions.name, "Metrics Demo University"),
        eq(institutions.countryCode, "MW")
      )
    )
    .limit(1);

  if (!institution) {
    [institution] = await db
      .insert(institutions)
      .values({
        name: "Metrics Demo University",
        shortName: "MDU",
        institutionType: "university",
        countryCode: "MW",
        description: "Demonstration institution for Study Hub. development.",
        isActive: true,
      })
      .returning();
  }

  const institutionRecord = requireRecord(institution, "institution");

  // 2. Create or retrieve the demonstration programme.
  let [programme] = await db
    .select()
    .from(programmes)
    .where(
      and(
        eq(programmes.institutionId, institutionRecord.id),
        eq(programmes.name, "Bachelor of Science in Example Studies")
      )
    )
    .limit(1);

  if (!programme) {
    [programme] = await db
      .insert(programmes)
      .values({
        institutionId: institutionRecord.id,
        name: "Bachelor of Science in Example Studies",
        code: "BSC-EXAMPLE",
        qualification: "Bachelor of Science",
        durationYears: 4,
        isActive: true,
      })
      .returning();
  }

  const programmeRecord = requireRecord(programme, "programme");

  // 3. Create or retrieve the academic year.
  let [academicYear] = await db
    .select()
    .from(academicYears)
    .where(
      and(
        eq(academicYears.institutionId, institutionRecord.id),
        eq(academicYears.name, "2026/2027")
      )
    )
    .limit(1);

  if (!academicYear) {
    [academicYear] = await db
      .insert(academicYears)
      .values({
        institutionId: institutionRecord.id,
        name: "2026/2027",
        startDate: "2026-09-01",
        endDate: "2027-06-30",
        isCurrent: true,
      })
      .returning();
  }

  const academicYearRecord = requireRecord(academicYear, "academic year");

  // 4. Create or retrieve the academic periods.
  const periodDefinitions = [
    {
      name: "Semester 1",
      sequence: 1,
      startDate: "2026-09-01",
      endDate: "2027-01-31",
      isCurrent: true,
    },
    {
      name: "Semester 2",
      sequence: 2,
      startDate: "2027-02-01",
      endDate: "2027-06-30",
      isCurrent: false,
    },
  ];

  const seededPeriods = [];

  for (const periodData of periodDefinitions) {
    let [period] = await db
      .select()
      .from(academicPeriods)
      .where(
        and(
          eq(academicPeriods.academicYearId, academicYearRecord.id),
          eq(academicPeriods.sequence, periodData.sequence)
        )
      )
      .limit(1);

    if (!period) {
      [period] = await db
        .insert(academicPeriods)
        .values({
          academicYearId: academicYearRecord.id,
          name: periodData.name,
          periodType: "semester",
          sequence: periodData.sequence,
          startDate: periodData.startDate,
          endDate: periodData.endDate,
          isCurrent: periodData.isCurrent,
        })
        .returning();
    }

    seededPeriods.push(period);
  }

  // 5. Create or retrieve demonstration modules.
  const moduleDefinitions = [
    {
      name: "Introduction to Example Studies",
      code: "DEMO-101",
      creditHours: 3,
    },
    {
      name: "Applied Example Studies",
      code: "DEMO-102",
      creditHours: 3,
    },
  ];

  const seededModules = [];

  for (const moduleData of moduleDefinitions) {
    let [module] = await db
      .select()
      .from(modules)
      .where(
        and(
          eq(modules.institutionId, institutionRecord.id),
          eq(modules.code, moduleData.code)
        )
      )
      .limit(1);

    if (!module) {
      [module] = await db
        .insert(modules)
        .values({
          institutionId: institutionRecord.id,
          name: moduleData.name,
          code: moduleData.code,
          creditHours: moduleData.creditHours,
          isActive: true,
        })
        .returning();
    }

    seededModules.push(module);
  }

  const firstModule = requireRecord(seededModules[0], "first module");
  const secondModule = requireRecord(seededModules[1], "second module");

  // 6. Link modules to the programme.
  const assignments = [
    {
      moduleId: firstModule.id,
      yearOfStudy: 1,
      periodSequence: 1,
    },
    {
      moduleId: secondModule.id,
      yearOfStudy: 1,
      periodSequence: 2,
    },
  ];

  for (const assignment of assignments) {
    const [existing] = await db
      .select()
      .from(programmeModules)
      .where(
        and(
          eq(programmeModules.programmeId, programmeRecord.id),
          eq(programmeModules.moduleId, assignment.moduleId),
          eq(programmeModules.yearOfStudy, assignment.yearOfStudy),
          eq(programmeModules.periodSequence, assignment.periodSequence)
        )
      )
      .limit(1);

    if (!existing) {
      await db.insert(programmeModules).values({
        programmeId: programmeRecord.id,
        moduleId: assignment.moduleId,
        yearOfStudy: assignment.yearOfStudy,
        periodSequence: assignment.periodSequence,
        isCompulsory: true,
      });
    }
  }

  console.log("Study Hub. development seed completed!");
  console.log({
    institution: institutionRecord.name,
    programme: programmeRecord.name,
    academicYear: academicYearRecord.name,
    periods: seededPeriods.length,
    modules: seededModules.length,
    programmeAssignments: assignments.length,
  });
}

seedDatabase()
  .catch((error) => {
    console.error("Development seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });