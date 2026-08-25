import type { Module, Assessment } from '../types';

// ============================================================
// MODULE GRADE PROJECTION
// ============================================================

export interface ModuleGradeProjection {
 moduleId: string;
 moduleName: string;
 moduleCode: string;
 targetGrade: number;
 totalWeightGraded: number; // e.g., 40 (%)
 totalWeightRemaining: number; // e.g., 60 (%)
 earnedMarksWeighted: number; // e.g., 28.8 (%)
 currentCourseworkPercentage: number; // e.g., 72%
 requiredExamScorePercentage: number | null; // e.g., 68.7%
 isAchievable: boolean;
 finalExamAssessment?: Assessment;
 targetMilestones: {
 label: string;
 targetScore: number;
 neededPercentage: number | null;
 isAchievable: boolean;
 }[];
}

// ============================================================
// CALCULATE MODULE GRADE
// ============================================================

export function calculateModuleGrade(
 module: Module,
 assessments: Assessment[]
): ModuleGradeProjection {
 const moduleAssessments = assessments.filter((a) => a.moduleId === module.id);

 let totalWeightGraded = 0;
 let earnedMarksWeighted = 0;

 // 1. Calculate earned marks from graded assessments
 const gradedAssessments = moduleAssessments.filter(
 (a) => a.status === 'graded' && a.scoreAchieved !== undefined
 );
 

 gradedAssessments.forEach((ass) => {
 totalWeightGraded += ass.weight;
 let scorePct = 0;
 // Score is already a percentage (we simplified the model)
 scorePct = ass.scoreAchieved!;
 earnedMarksWeighted += (scorePct * ass.weight) / 100;
 });

 const totalWeightRemaining = 100 - totalWeightGraded;
 const currentCourseworkPercentage =
 totalWeightGraded > 0 ? (earnedMarksWeighted / totalWeightGraded) * 100 : 0;

 // 2. Calculate required exam score
 let requiredExamScorePercentage: number | null = null;
 let isAchievable = true;

 if (totalWeightRemaining > 0) {
 const marksNeeded = module.targetGrade - earnedMarksWeighted;
 if (marksNeeded <= 0) {
 requiredExamScorePercentage = 0; // Already met!
 } else {
 const neededPct = (marksNeeded / totalWeightRemaining) * 100;
 requiredExamScorePercentage = Math.round(neededPct * 10) / 10;
 if (neededPct > 100) {
 isAchievable = false;
 }
 }
 } else {
 // Everything is graded
 isAchievable = earnedMarksWeighted >= module.targetGrade;
 }

 // 3. Target milestones (degree classifications)
 const milestones = [
 { label: 'First Class (70%)', targetScore: 70 },
 { label: 'Upper Second 2:1 (60%)', targetScore: 60 },
 { label: 'Lower Second 2:2 (50%)', targetScore: 50 },
 { label: 'Pass Mark (40%)', targetScore: 40 },
 ];

 const targetMilestones = milestones.map((m) => {
 if (totalWeightRemaining <= 0) {
 return {
 label: m.label,
 targetScore: m.targetScore,
 neededPercentage: null,
 isAchievable: earnedMarksWeighted >= m.targetScore,
 };
 }
 const needed = ((m.targetScore - earnedMarksWeighted) / totalWeightRemaining) * 100;
 const rounded = Math.round(needed * 10) / 10;
 return {
 label: m.label,
 targetScore: m.targetScore,
 neededPercentage: rounded < 0 ? 0 : rounded,
 isAchievable: rounded <= 100,
 };
 });

 // 4. Find final exam
 const finalExamAssessment = moduleAssessments.find(
 (a) => a.type === 'Final Exam' || a.title.toLowerCase().includes('final')
 );

 return {
 moduleId: module.id,
 moduleName: module.name,
 moduleCode: module.code,
 targetGrade: module.targetGrade,
 totalWeightGraded: Math.round(totalWeightGraded * 10) / 10,
 totalWeightRemaining: Math.round(totalWeightRemaining * 10) / 10,
 earnedMarksWeighted: Math.round(earnedMarksWeighted * 100) / 100,
 currentCourseworkPercentage: Math.round(currentCourseworkPercentage * 10) / 10,
 requiredExamScorePercentage,
 isAchievable,
 finalExamAssessment,
 targetMilestones,
 };
}

// ============================================================
// SEMESTER OVERALL
// ============================================================

export interface SemesterOverall {
 averageCurrentCoursework: number;
 totalCredits: number;
 overallTargetGrade: number;
 completedCredits: number;
 modulesAssessed: number;
 totalModules: number;
}

export function calculateSemesterOverall(
 modules: Module[],
 assessments: Assessment[]
): SemesterOverall {
 if (modules.length === 0) {
 return {
 averageCurrentCoursework: 0,
 totalCredits: 0,
 overallTargetGrade: 70,
 completedCredits: 0,
 modulesAssessed: 0,
 totalModules: 0,
 };
 }

 let totalCredits = 0;
 let totalTargetSum = 0;
 let weightedCourseworkSum = 0;
 let gradedCreditSum = 0;
 let modulesAssessed = 0;

 modules.forEach((mod) => {
 const credits = mod.credits || 15;
 totalCredits += credits;
 totalTargetSum += (mod.targetGrade || 70) * credits;

 const projection = calculateModuleGrade(mod, assessments);
 if (projection.totalWeightGraded > 0) {
 weightedCourseworkSum += projection.currentCourseworkPercentage * credits;
 gradedCreditSum += credits;
 modulesAssessed++;
 }
 });

 const averageCurrentCoursework =
 gradedCreditSum > 0 ? Math.round((weightedCourseworkSum / gradedCreditSum) * 10) / 10 : 0;

 const overallTargetGrade =
 totalCredits > 0 ? Math.round(totalTargetSum / totalCredits) : 70;

 return {
 averageCurrentCoursework,
 totalCredits,
 overallTargetGrade,
 completedCredits: gradedCreditSum,
 modulesAssessed,
 totalModules: modules.length,
 };
}

// ============================================================
// PREDICT FINAL GRADE
// ============================================================

export interface FinalGradePrediction {
 moduleId: string;
 moduleName: string;
 moduleCode: string;
 targetGrade: number;
 currentGrade: number; // Current weighted grade
 predictedFinal: number | null; // Based on remaining work
 remainingWeight: number;
 isComplete: boolean;
 gradeClassification: string;
 color: string;
}

export function predictFinalGrade(
 module: Module,
 assessments: Assessment[],
 assumedExamScore?: number
): FinalGradePrediction {
 const projection = calculateModuleGrade(module, assessments);

 let predictedFinal: number | null = null;
 if (projection.totalWeightRemaining > 0 && assumedExamScore !== undefined) {
 predictedFinal = Math.round(
 (projection.earnedMarksWeighted + (assumedExamScore * projection.totalWeightRemaining) / 100) * 10
 ) / 10;
 } else if (projection.totalWeightRemaining === 0) {
 predictedFinal = projection.earnedMarksWeighted;
 }

 // Determine classification
 const grade = predictedFinal ?? projection.earnedMarksWeighted;
 let gradeClassification = 'Pass';
 let color = 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-300';

 if (grade >= 70) {
 gradeClassification = 'First Class Honours (1st)';
 color = 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300';
 } else if (grade >= 60) {
 gradeClassification = 'Upper Second (2:1)';
 color = 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300';
 } else if (grade >= 50) {
 gradeClassification = 'Lower Second (2:2)';
 color = 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-300';
 } else if (grade >= 40) {
 gradeClassification = 'Third Class / Pass';
 color = 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300';
 } else if (grade > 0) {
 gradeClassification = 'Fail';
 color = 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-300';
 }

 return {
 moduleId: module.id,
 moduleName: module.name,
 moduleCode: module.code,
 targetGrade: module.targetGrade,
 currentGrade: projection.earnedMarksWeighted,
 predictedFinal,
 remainingWeight: projection.totalWeightRemaining,
 isComplete: projection.totalWeightRemaining === 0,
 gradeClassification,
 color,
 };
}

// ============================================================
// GET ALL MODULE PREDICTIONS
// ============================================================

export function getAllModulePredictions(
 modules: Module[],
 assessments: Assessment[],
 assumedExamScore?: number
): FinalGradePrediction[] {
 return modules.map((module) =>
 predictFinalGrade(module, assessments, assumedExamScore)
 );
}

// ============================================================
// GET MODULE GRADE STATUS
// ============================================================

export interface GradeStatus {
 moduleId: string;
 moduleName: string;
 moduleCode: string;
 status: 'on_track' | 'at_risk' | 'behind' | 'complete';
 message: string;
 color: string;
}

export function getModuleGradeStatus(
 module: Module,
 assessments: Assessment[]
): GradeStatus {
 const projection = calculateModuleGrade(module, assessments);

 // If complete
 if (projection.totalWeightRemaining === 0) {
 const metTarget = projection.earnedMarksWeighted >= module.targetGrade;
 return {
 moduleId: module.id,
 moduleName: module.name,
 moduleCode: module.code,
 status: 'complete',
 message: metTarget
 ? ` Achieved ${projection.earnedMarksWeighted}% (Target: ${module.targetGrade}%)`
 : ` Final: ${projection.earnedMarksWeighted}% (Target: ${module.targetGrade}%)`,
 color: metTarget ? 'text-emerald-600' : 'text-amber-600',
 };
 }

 // Check if on track
 const remainingWeight = projection.totalWeightRemaining;
 const neededOnRemaining = projection.requiredExamScorePercentage;

 if (neededOnRemaining === null) {
 return {
 moduleId: module.id,
 moduleName: module.name,
 moduleCode: module.code,
 status: 'on_track',
 message: ` Already at target! Need 0% on remaining ${remainingWeight}%`,
 color: 'text-emerald-600',
 };
 }

 if (neededOnRemaining <= 50) {
 return {
 moduleId: module.id,
 moduleName: module.name,
 moduleCode: module.code,
 status: 'on_track',
 message: ` On track! Need ${neededOnRemaining}% on remaining ${remainingWeight}%`,
 color: 'text-emerald-600',
 };
 }

 if (neededOnRemaining <= 70) {
 return {
 moduleId: module.id,
 moduleName: module.name,
 moduleCode: module.code,
 status: 'at_risk',
 message: ` At risk! Need ${neededOnRemaining}% on remaining ${remainingWeight}%`,
 color: 'text-amber-600',
 };
 }

 return {
 moduleId: module.id,
 moduleName: module.name,
 moduleCode: module.code,
 status: 'behind',
 message: ` Behind! Need ${neededOnRemaining}% on remaining ${remainingWeight}%`,
 color: 'text-rose-600',
 };
}

// ============================================================
// GET ASSESSMENT BREAKDOWN
// ============================================================

export interface AssessmentBreakdown {
 totalWeight: number;
 gradedWeight: number;
 submittedWeight: number;
 upcomingWeight: number;
 earnedMarks: number;
 potentialMarks: number;
 assessments: {
 id: string;
 title: string;
 weight: number;
 score: number | null;
 status: string;
 contribution: number | null;
 }[];
}

export function getAssessmentBreakdown(
 moduleId: string,
 assessments: Assessment[]
): AssessmentBreakdown {
 const moduleAssessments = assessments.filter((a) => a.moduleId === moduleId);

 let totalWeight = 0;
 let gradedWeight = 0;
 let submittedWeight = 0;
 let upcomingWeight = 0;
 let earnedMarks = 0;


 const breakdown = moduleAssessments.map((ass) => {
 totalWeight += ass.weight;

 let score: number | null = null;
 let contribution: number | null = null;

 if (ass.status === 'graded' && ass.scoreAchieved !== undefined) {
 score = ass.scoreAchieved;
 gradedWeight += ass.weight;
 earnedMarks += (ass.scoreAchieved * ass.weight) / 100;
 contribution = Math.round(((ass.scoreAchieved * ass.weight) / 100) * 10) / 10;
 } else if (ass.status === 'submitted') {
 submittedWeight += ass.weight;
 } else {
 upcomingWeight += ass.weight;
 }

 return {
 id: ass.id,
 title: ass.title,
 weight: ass.weight,
 score,
 status: ass.status,
 contribution,
 };
 });

 return {
 totalWeight,
 gradedWeight,
 submittedWeight,
 upcomingWeight,
 earnedMarks: Math.round(earnedMarks * 10) / 10,
 potentialMarks: Math.round((earnedMarks + (upcomingWeight + submittedWeight)) * 10) / 10,
 assessments: breakdown,
 };
}

// ============================================================
// IS MODULE COMPLETE
// ============================================================

export function isModuleComplete(moduleId: string, assessments: Assessment[]): boolean {
 const moduleAssessments = assessments.filter((a) => a.moduleId === moduleId);
 const totalWeight = moduleAssessments.reduce((sum, a) => sum + a.weight, 0);
 const gradedWeight = moduleAssessments
 .filter((a) => a.status === 'graded')
 .reduce((sum, a) => sum + a.weight, 0);
 return totalWeight > 0 && gradedWeight >= totalWeight;
}

// ============================================================
// GET REMAINING ASSESSMENTS
// ============================================================

export function getRemainingAssessments(
 moduleId: string,
 assessments: Assessment[]
): Assessment[] {
 return assessments
 .filter((a) => a.moduleId === moduleId && a.status !== 'graded')
 .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

// ============================================================
// GET UPCOMING ASSESSMENTS (Global)
// ============================================================

export function getUpcomingAssessments(
 assessments: Assessment[],
 daysAhead: number = 30
): Assessment[] {
 const now = new Date();
 const future = new Date(now);
 future.setDate(future.getDate() + daysAhead);

 return assessments
 .filter((a) => {
 const date = new Date(a.date);
 return date >= now && date <= future && a.status !== 'graded';
 })
 .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}