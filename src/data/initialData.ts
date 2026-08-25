import type { AcademicState } from '../types';

export const INITIAL_ACADEMIC_STATE: AcademicState = {
  profile: {
    name: '',                    // ← YOU set this
    targetGrade: 75,             // ← YOU set this (degree target)
    reminderMinutes: 15,         // ← YOU set this
    dailyTargetTopics: 2,        // ← YOU set this
    criticalThreshold: 40,       // ← YOU set this (16/40 = 40%)
    midSemesterTarget: 75,       // ← YOU set this (30/40 = 75%)
    reviewIntervals: {
      weak: 1,                   // ← YOU can customize these
      developing: 3,
      good: 7,
      confident: 14,
    },
  },
  semester: {
    name: '',                    // ← YOU set this
    startDate: '',               // ← YOU set this
    endDate: '',                 // ← YOU set this
    totalWeeks: 0,               // ← YOU set this
    currentWeek: 1,              // ← YOU set this
  },
  modules: [],
  topics: [],
  timetable: [],
  assessments: [],
  studySessions: [],
};