// ============================================================
// MASTERY & CORE TYPES
// ============================================================

export type MasteryLevel = 'not_started' | 'weak' | 'developing' | 'good' | 'confident';

export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export type AssessmentType = 'Test' | 'Assignment' | 'Practical' | 'Presentation' | 'Midterm' | 'Final Exam' | 'Weekly Exam';

export type UnderstandingRating = 'weak' | 'partial' | 'good' | 'confident';

export type AssessmentStatus = 'upcoming' | 'submitted' | 'graded';

// ============================================================
// MODULE
// ============================================================

export interface Module {
  id: string;
  name: string;
  code: string;
  lecturer: string;
  room: string;
  credits: number;
  targetGrade: number;
  color: string;
}

// ============================================================
// TOPIC
// ============================================================

export interface Topic {
  id: string;
  moduleId: string;
  name: string;
  mastery: MasteryLevel;
  lastStudied?: string;
  nextReview: string;
  notes?: string;
  keyConcepts?: string[];
  problem?: string;
}

// ============================================================
// TIMETABLE
// ============================================================

export interface TimetableSlot {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  moduleId: string;
  lectureName: string;
  venue: string;
  lecturer: string;
}

// ============================================================
// ASSESSMENT
// ============================================================

export interface Assessment {
  id: string;
  moduleId: string;
  title: string;
  type: AssessmentType;
  date: string;
  weight: number;
  scoreAchieved?: number;
  status: AssessmentStatus;
  notes?: string;
}

// ============================================================
// STUDY SESSION
// ============================================================

export interface StudySession {
  id: string;
  topicId: string;
  moduleId: string;
  date: string;
  durationMinutes: number;
  understanding: UnderstandingRating;
  notes?: string;
}

// ============================================================
// SEMESTER
// ============================================================

export interface SemesterConfig {
  name: string;
  startDate: string;
  endDate: string;
  totalWeeks: number;
  currentWeek: number;
}

// ============================================================
// PROFILE
// ============================================================

export interface UserProfile {
  name: string;
  targetGrade: number;           // Your degree target (e.g., 75%)
  reminderMinutes: number;       // Class reminder time
  dailyTargetTopics: number;     // Daily study goal
  criticalThreshold: number;     // Failure line (e.g., 40% = 16/40)
  midSemesterTarget: number;     // Mid-semester target (e.g., 75% = 30/40)
  reviewIntervals: {             // Spaced repetition intervals
    weak: number;               // Days until next review for weak topics
    developing: number;         // Days until next review for developing topics
    good: number;               // Days until next review for good topics
    confident: number;          // Days until next review for confident topics
  };
}


// ============================================================
// MAIN STATE
// ============================================================

export interface AcademicState {
  profile: UserProfile;
  semester: SemesterConfig;
  modules: Module[];
  topics: Topic[];
  timetable: TimetableSlot[];
  assessments: Assessment[];
  studySessions: StudySession[];
}
