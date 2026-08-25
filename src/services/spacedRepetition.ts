import type { MasteryLevel, Topic, UserProfile } from '../types';

// ============================================================
// GET REVIEW INTERVALS FROM PROFILE
// ============================================================

/**
 * Gets the review intervals from the user's profile
 * Falls back to defaults if not set
 */
export function getReviewIntervals(profile: UserProfile): Record<MasteryLevel, number> {
  return {
    not_started: profile.reviewIntervals?.weak || 1,
    weak: profile.reviewIntervals?.weak || 1,
    developing: profile.reviewIntervals?.developing || 3,
    good: profile.reviewIntervals?.good || 7,
    confident: profile.reviewIntervals?.confident || 14,
  };
}

// ============================================================
// CALCULATE NEXT REVIEW DATE
// ============================================================

/**
 * Calculates when a topic should be reviewed next based on mastery level
 * and the user's custom review intervals
 * 
 * @param mastery - Current mastery level of the topic
 * @param profile - User profile containing review intervals
 * @param baseDate - Date to calculate from (defaults to today)
 * @returns ISO date string (YYYY-MM-DD)
 * 
 * @example
 * calculateNextReviewDate('weak', profile) // returns "2026-08-23" (if today is 2026-08-22)
 * calculateNextReviewDate('confident', profile, new Date('2026-08-22')) // returns "2026-09-05"
 */
export function calculateNextReviewDate(
  mastery: MasteryLevel,
  profile: UserProfile,
  baseDate: Date = new Date()
): string {
  const intervals = getReviewIntervals(profile);
  const daysToAdd = intervals[mastery] || 1;
  const nextDate = new Date(baseDate);
  nextDate.setDate(nextDate.getDate() + daysToAdd);
  return nextDate.toISOString().split('T')[0];
}

// ============================================================
// CHECK IF TOPIC IS DUE FOR REVIEW
// ============================================================

/**
 * Checks if a topic is due for review today or is overdue
 * 
 * @param topic - The topic to check
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns true if the topic needs review
 * 
 * @example
 * const topic = { nextReview: '2026-08-22' };
 * isTopicDueForReview(topic, '2026-08-23') // returns true
 * isTopicDueForReview(topic, '2026-08-21') // returns false
 */
export function isTopicDueForReview(
  topic: Topic,
  currentDateStr: string = new Date().toISOString().split('T')[0]
): boolean {
  if (!topic.nextReview) return false;
  return topic.nextReview <= currentDateStr;
}

// ============================================================
// GET ALL TOPICS DUE FOR REVIEW
// ============================================================

/**
 * Filters a list of topics to only those due for review
 * 
 * @param topics - Array of topics to filter
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Array of topics that need review
 * 
 * @example
 * const dueTopics = getTopicsDueForReview(allTopics, '2026-08-23');
 */
export function getTopicsDueForReview(
  topics: Topic[],
  currentDateStr: string = new Date().toISOString().split('T')[0]
): Topic[] {
  return topics.filter((topic) => isTopicDueForReview(topic, currentDateStr));
}

// ============================================================
// GET TOPICS DUE FOR REVIEW BY MODULE
// ============================================================

/**
 * Groups topics due for review by their module ID
 * 
 * @param topics - Array of topics
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Object with moduleId as keys and arrays of topics as values
 * 
 * @example
 * const dueByModule = getTopicsDueForReviewByModule(allTopics);
 * // { "mod-1": [topic1, topic2], "mod-2": [topic3] }
 */
export function getTopicsDueForReviewByModule(
  topics: Topic[],
  currentDateStr: string = new Date().toISOString().split('T')[0]
): Record<string, Topic[]> {
  const dueTopics = getTopicsDueForReview(topics, currentDateStr);
  return dueTopics.reduce((acc, topic) => {
    if (!acc[topic.moduleId]) {
      acc[topic.moduleId] = [];
    }
    acc[topic.moduleId].push(topic);
    return acc;
  }, {} as Record<string, Topic[]>);
}

// ============================================================
// GET URGENT TOPICS (Due today or overdue)
// ============================================================

/**
 * Gets topics that are due today or overdue (highest priority)
 * 
 * @param topics - Array of topics
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Array of urgent topics
 * 
 * @example
 * const urgent = getUrgentTopics(allTopics);
 * // Only topics where nextReview <= today
 */
export function getUrgentTopics(
  topics: Topic[],
  currentDateStr: string = new Date().toISOString().split('T')[0]
): Topic[] {
  return topics.filter((topic) => {
    if (!topic.nextReview) return false;
    return topic.nextReview <= currentDateStr;
  });
}

// ============================================================
// GET UPCOMING REVIEWS (Next 7 days)
// ============================================================

/**
 * Gets topics due for review in the next 7 days (excluding urgent/overdue)
 * 
 * @param topics - Array of topics
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Array of upcoming topics
 * 
 * @example
 * const upcoming = getUpcomingReviews(allTopics);
 * // Topics with nextReview between tomorrow and 7 days from now
 */
export function getUpcomingReviews(
  topics: Topic[],
  currentDateStr: string = new Date().toISOString().split('T')[0]
): Topic[] {
  const currentDate = new Date(currentDateStr);
  const futureDate = new Date(currentDate);
  futureDate.setDate(futureDate.getDate() + 7);
  const futureDateStr = futureDate.toISOString().split('T')[0];

  return topics.filter((topic) => {
    if (!topic.nextReview) return false;
    // Exclude urgent (due today or earlier)
    if (topic.nextReview <= currentDateStr) return false;
    // Include if within next 7 days
    return topic.nextReview <= futureDateStr;
  });
}

// ============================================================
// GET TOPICS BY MASTERY LEVEL
// ============================================================

/**
 * Groups topics by their mastery level
 * 
 * @param topics - Array of topics
 * @returns Object with mastery levels as keys and arrays of topics as values
 * 
 * @example
 * const grouped = getTopicsByMastery(allTopics);
 * // { "weak": [topic1, topic2], "confident": [topic3] }
 */
export function getTopicsByMastery(
  topics: Topic[]
): Record<MasteryLevel, Topic[]> {
  const result: Record<MasteryLevel, Topic[]> = {
    not_started: [],
    weak: [],
    developing: [],
    good: [],
    confident: [],
  };

  topics.forEach((topic) => {
    if (result[topic.mastery]) {
      result[topic.mastery].push(topic);
    }
  });

  return result;
}

// ============================================================
// CALCULATE MASTERY STATISTICS
// ============================================================

/**
 * Calculates mastery statistics for a list of topics
 * 
 * @param topics - Array of topics
 * @returns Statistics object
 * 
 * @example
 * const stats = getMasteryStats(allTopics);
 * // { total: 10, mastered: 4, weak: 2, notStarted: 1, percentMastered: 40 }
 */
export function getMasteryStats(topics: Topic[]) {
  const total = topics.length;
  const mastered = topics.filter(
    (t) => t.mastery === 'good' || t.mastery === 'confident'
  ).length;
  const weak = topics.filter((t) => t.mastery === 'weak').length;
  const notStarted = topics.filter((t) => t.mastery === 'not_started').length;
  const developing = topics.filter((t) => t.mastery === 'developing').length;

  return {
    total,
    mastered,
    weak,
    developing,
    notStarted,
    percentMastered: total > 0 ? Math.round((mastered / total) * 100) : 0,
    percentWeak: total > 0 ? Math.round((weak / total) * 100) : 0,
  };
}

// ============================================================
// GET REVIEW SCHEDULE (For a topic)
// ============================================================

/**
 * Gets the review schedule for a topic (when it was last studied and when to review)
 * 
 * @param topic - The topic
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Schedule object with dates
 * 
 * @example
 * const schedule = getReviewSchedule(topic);
 * // { lastStudied: "2026-08-22", nextReview: "2026-08-29", daysUntilReview: 7 }
 */
export function getReviewSchedule(
  topic: Topic,
  currentDateStr: string = new Date().toISOString().split('T')[0]
) {
  const today = new Date(currentDateStr);

  let daysSinceLastStudy = 0;
  if (topic.lastStudied) {
    const lastDate = new Date(topic.lastStudied);
    daysSinceLastStudy = Math.floor(
      (today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
    );
  }

  let daysUntilReview = 0;
  if (topic.nextReview) {
    const reviewDate = new Date(topic.nextReview);
    daysUntilReview = Math.ceil(
      (reviewDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
  }

  return {
    lastStudied: topic.lastStudied || 'Never',
    nextReview: topic.nextReview || 'Not scheduled',
    daysSinceLastStudy,
    daysUntilReview,
    isOverdue: daysUntilReview < 0,
    isDueToday: daysUntilReview === 0,
    isDueSoon: daysUntilReview > 0 && daysUntilReview <= 3,
  };
}

// ============================================================
// GET RECOMMENDED STUDY ORDER
// ============================================================

/**
 * Returns topics in order of priority for studying
 * Priority order:
 * 1. Overdue reviews (most overdue first)
 * 2. Due today
 * 3. Weak mastery topics
 * 4. Not started topics
 * 5. Upcoming reviews (soonest first)
 * 
 * @param topics - Array of topics
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Array of topics sorted by priority
 * 
 * @example
 * const ordered = getRecommendedStudyOrder(allTopics);
 * // Returns topics sorted: most urgent first
 */
export function getRecommendedStudyOrder(
  topics: Topic[],
  currentDateStr: string = new Date().toISOString().split('T')[0]
): Topic[] {
  return [...topics].sort((a, b) => {
    // Priority scoring
    const getScore = (topic: Topic): number => {
      let score = 0;

      // 1. Review status (highest weight)
      if (topic.nextReview) {
        const daysUntil = Math.ceil(
          (new Date(topic.nextReview).getTime() - new Date(currentDateStr).getTime()) /
          (1000 * 60 * 60 * 24)
        );
        if (daysUntil < 0) {
          // Overdue: more overdue = higher score
          score += 100 + Math.abs(daysUntil) * 5;
        } else if (daysUntil === 0) {
          score += 90; // Due today
        } else if (daysUntil <= 3) {
          score += 70 - daysUntil * 5; // Due soon
        } else if (daysUntil <= 7) {
          score += 50 - daysUntil * 2;
        }
      }

      // 2. Mastery level
      switch (topic.mastery) {
        case 'weak':
          score += 40;
          break;
        case 'not_started':
          score += 30;
          break;
        case 'developing':
          score += 20;
          break;
        case 'good':
          score += 5;
          break;
        case 'confident':
          score += 0;
          break;
      }

      return score;
    };

    return getScore(b) - getScore(a);
  });
}

// ============================================================
// GET STUDY SUMMARY (For Dashboard)
// ============================================================

/**
 * Gets a comprehensive study summary for the dashboard
 * 
 * @param topics - Array of topics
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Summary object
 * 
 * @example
 * const summary = getStudySummary(allTopics);
 * // { dueToday: 2, overdue: 1, upcoming: 5, total: 20 }
 */
export function getStudySummary(
  topics: Topic[],
  currentDateStr: string = new Date().toISOString().split('T')[0]
) {
  const dueToday = topics.filter(
    (t) => t.nextReview === currentDateStr
  ).length;

  const overdue = topics.filter(
    (t) => t.nextReview && t.nextReview < currentDateStr
  ).length;

  const upcoming = topics.filter((t) => {
    if (!t.nextReview) return false;
    if (t.nextReview <= currentDateStr) return false;
    const daysUntil = Math.ceil(
      (new Date(t.nextReview).getTime() - new Date(currentDateStr).getTime()) /
      (1000 * 60 * 60 * 24)
    );
    return daysUntil <= 7;
  }).length;

  const weak = topics.filter((t) => t.mastery === 'weak').length;
  const notStarted = topics.filter((t) => t.mastery === 'not_started').length;
  const mastered = topics.filter(
    (t) => t.mastery === 'good' || t.mastery === 'confident'
  ).length;

  return {
    dueToday,
    overdue,
    upcoming,
    weak,
    notStarted,
    mastered,
    total: topics.length,
    hasUrgentTasks: dueToday > 0 || overdue > 0,
    nextReviewDate: getNextReviewDate(topics, currentDateStr),
  };
}

// ============================================================
// GET NEXT REVIEW DATE (Earliest upcoming review)
// ============================================================

/**
 * Gets the earliest upcoming review date (excluding overdue)
 * 
 * @param topics - Array of topics
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Next review date as string or null if none
 */
export function getNextReviewDate(
  topics: Topic[],
  currentDateStr: string = new Date().toISOString().split('T')[0]
): string | null {
  const futureReviews = topics
    .filter((t) => t.nextReview && t.nextReview > currentDateStr)
    .map((t) => t.nextReview)
    .sort();

  return futureReviews.length > 0 ? futureReviews[0] : null;
}

// ============================================================
// GET TOPICS BY URGENCY (For Dashboard)
// ============================================================

/**
 * Gets topics categorized by urgency level
 * 
 * @param topics - Array of topics
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Object with urgency levels as keys and arrays of topics as values
 */
export function getTopicsByUrgency(
  topics: Topic[],
  currentDateStr: string = new Date().toISOString().split('T')[0]
): {
  critical: Topic[];
  urgent: Topic[];
  dueSoon: Topic[];
  onTrack: Topic[];
} {
  const critical: Topic[] = [];
  const urgent: Topic[] = [];
  const dueSoon: Topic[] = [];
  const onTrack: Topic[] = [];

  topics.forEach((topic) => {
    if (!topic.nextReview) {
      onTrack.push(topic);
      return;
    }

    const daysUntil = Math.ceil(
      (new Date(topic.nextReview).getTime() - new Date(currentDateStr).getTime()) /
      (1000 * 60 * 60 * 24)
    );

    // Check if weak mastery increases urgency
    const isWeak = topic.mastery === 'weak' || topic.mastery === 'not_started';

    if (daysUntil < 0) {
      // Overdue — always critical
      critical.push(topic);
    } else if (daysUntil === 0) {
      // Due today — always urgent
      urgent.push(topic);
    } else if (daysUntil <= 3 && isWeak) {
      // Due soon AND weak = critical
      critical.push(topic);
    } else if (daysUntil <= 3) {
      // Due soon = urgent
      urgent.push(topic);
    } else if (daysUntil <= 7 && isWeak) {
      // Weak but not due soon = due soon
      dueSoon.push(topic);
    } else if (daysUntil <= 7) {
      dueSoon.push(topic);
    } else {
      onTrack.push(topic);
    }
  });

  return { critical, urgent, dueSoon, onTrack };
}

// ============================================================
// GET REVIEW PROGRESS
// ============================================================

/**
 * Gets overall review progress statistics
 * 
 * @param topics - Array of topics
 * @param currentDateStr - Current date as ISO string (YYYY-MM-DD)
 * @returns Progress statistics
 */
export function getReviewProgress(
  topics: Topic[],
  currentDateStr: string = new Date().toISOString().split('T')[0]
) {
  const total = topics.length;
  const reviewed = topics.filter((t) => t.lastStudied).length;
  const upToDate = topics.filter(
    (t) => t.nextReview && t.nextReview > currentDateStr
  ).length;
  const overdue = topics.filter(
    (t) => t.nextReview && t.nextReview <= currentDateStr
  ).length;

  return {
    total,
    reviewed,
    upToDate,
    overdue,
    percentReviewed: total > 0 ? Math.round((reviewed / total) * 100) : 0,
    percentUpToDate: total > 0 ? Math.round((upToDate / total) * 100) : 0,
  };
}