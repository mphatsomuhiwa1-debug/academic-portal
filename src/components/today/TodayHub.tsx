import React, { useState, useEffect } from 'react';
import { useAcademic } from '../../context/AcademicContext';
import {
 getStudySummary,
 getUrgentTopics,
} from '../../services/spacedRepetition';
import { calculateModuleGrade, calculateSemesterOverall } from '../../services/gradeCalculator';
import {
 Calendar,
 Clock,
 MapPin,
 GraduationCap,
 AlertCircle,
 Target,
 BookOpen,
 ChevronRight,
 Play,
 Sparkles,
 Bell,
} from 'lucide-react';

// ============================================================
// TODAY HUB — Your Command Center
// ============================================================

export const TodayHub: React.FC = () => {
 const { state, currentDateStr, startTimer, setActiveTab } = useAcademic();

 // ============================================================
 // 1. GET TODAY'S DATA
 // ============================================================

 // Today's date info
 const today = new Date(currentDateStr);
 const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
 const todayDayName = dayNames[today.getDay()] as 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';

 // Today's classes
 const todayClasses = state.timetable
 .filter((slot) => slot.day === todayDayName)
 .sort((a, b) => a.startTime.localeCompare(b.startTime));

 // Module map for lookups
 const moduleMap = new Map(state.modules.map((m) => [m.id, m]));

 // Topics due for review
 const urgentTopics = getUrgentTopics(state.topics, currentDateStr);

 // Topics for today's modules (what you should study today)
 const todayModuleIds = todayClasses.map((c) => c.moduleId);
 const todaysModuleTopics = state.topics.filter(
 (t) => todayModuleIds.includes(t.moduleId)
 );

 // Problem topics (topics with problems noted + weak topics in today's modules)
 const problemTopics = todaysModuleTopics.filter(
 (t) => t.problem || t.mastery === 'weak' || t.mastery === 'not_started'
 );

 // Study summary
 const summary = getStudySummary(state.topics, currentDateStr);

 // Grade projections
 const gradeProjections = state.modules.map((m) =>
 calculateModuleGrade(m, state.assessments)
 );

 // Semester overall
 const semesterOverall = calculateSemesterOverall(state.modules, state.assessments);

 // Countdowns
 const now = new Date(currentDateStr);
 const upcomingAssessments = state.assessments
 .filter((a) => new Date(a.date) >= now)
 .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
 .slice(0, 5);

 // Study streak
 const studyStreak = calculateStudyStreak(state.studySessions, currentDateStr);

 // ============================================================
 // 2. CLASS REMINDER SYSTEM
 // ============================================================

 const [showReminder, setShowReminder] = useState(false);
 const [reminderClass, setReminderClass] = useState<typeof todayClasses[0] | null>(null);

 useEffect(() => {
 // Check if any class is within reminder minutes
 const reminderMinutes = state.profile.reminderMinutes || 15;
 const now = new Date();

 for (const slot of todayClasses) {
 const [h, m] = slot.startTime.split(':').map(Number);
 const classTime = new Date(now);
 classTime.setHours(h, m, 0, 0);

 const diffMinutes = (classTime.getTime() - now.getTime()) / 1000 / 60;

 if (diffMinutes > 0 && diffMinutes <= reminderMinutes) {
 setShowReminder(true);
 setReminderClass(slot);

 // Browser notification
 const mod = moduleMap.get(slot.moduleId);
 if ('Notification' in window && Notification.permission === 'granted') {
 new Notification(` Class in ${Math.round(diffMinutes)} minutes!`, {
 body: `${slot.lectureName} with ${slot.lecturer || mod?.lecturer || 'TBA'} at ${slot.venue}`,
 tag: `class-${slot.id}`,
 requireInteraction: true,
 });
 }
 break;
 }
 }

 // Request notification permission
 if ('Notification' in window && Notification.permission === 'default') {
 Notification.requestPermission();
 }
 }, [todayClasses, state.profile.reminderMinutes]);

 // ============================================================
 // 3. WHAT IF SIMULATOR
 // ============================================================

 const [simulatedScores, setSimulatedScores] = useState<Record<string, number>>({});

 const getSimulatedFinal = (moduleId: string, examScore: number) => {
 const proj = gradeProjections.find((p) => p.moduleId === moduleId);
 if (!proj || proj.totalWeightRemaining === 0) return null;
 const totalEarned = proj.earnedMarksWeighted;
 const remainingWeight = proj.totalWeightRemaining;
 return Math.round((totalEarned + (examScore * remainingWeight) / 100) * 10) / 10;
 };

 // ============================================================
 // 4. ACADEMIC RADAR — Your Performance Status
 // ============================================================

 const AcademicRadar: React.FC = () => {
 const { state } = useAcademic();
 // Calculate current average
 const moduleAverages = state.modules.map((mod) => {
 const proj = calculateModuleGrade(mod, state.assessments);
 return proj.currentCourseworkPercentage || 0;
 });

 const currentAverage = moduleAverages.length > 0
 ? Math.round(moduleAverages.reduce((a, b) => a + b, 0) / moduleAverages.length)
 : 0;

 const target = state.profile.targetGrade || 75;
 const criticalThreshold = state.profile.criticalThreshold || 40;
 const gap = currentAverage - target;

 // Determine status
 let statusLabel: string;
 let statusColor: string;
 let statusIcon: string;

 if (currentAverage === 0) {
 statusLabel = ' No Data Yet';
 statusColor = 'text-white/40';
 statusIcon = '';
 } else if (currentAverage < criticalThreshold) {
 statusLabel = ' CRITICAL — Below Failure Threshold!';
 statusColor = 'text-rose-500';
 statusIcon = '';
 } else if (currentAverage < 65) {
 statusLabel = ' Danger — Well Below Target';
 statusColor = 'text-rose-400';
 statusIcon = '';
 } else if (currentAverage < target) {
 statusLabel = ` Watch — ${Math.round(target - currentAverage)}% Below Target`;
 statusColor = 'text-amber-400';
 statusIcon = '';
 } else if (currentAverage < target + 10) {
 statusLabel = ` On Track — ${Math.round(currentAverage - target)}% Above Target`;
 statusColor = 'text-emerald-400';
 statusIcon = '';
 } else {
 statusLabel = ' Excellent — Exceeding Target!';
 statusColor = 'text-emerald-500';
 statusIcon = '';
 }

 return (
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-5">
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
 <div>
 <div className="flex items-center gap-2">
 <span className="text-2xl">{statusIcon}</span>
 <span className={`text-sm font-bold ${statusColor}`}>
 {statusLabel}
 </span>
 </div>
 <div className="flex flex-wrap items-center gap-4 mt-2">
 <div>
 <span className="text-xs text-white/40">Current Average</span>
 <div className="text-2xl font-bold text-white">
 {currentAverage > 0 ? `${currentAverage}%` : '—'}
 </div>
 </div>
 <div>
 <span className="text-xs text-white/40">Target</span>
 <div className="text-2xl font-bold text-white/60">
 {target}%
 </div>
 </div>
 <div>
 <span className="text-xs text-white/40">Gap</span>
 <div className={`text-2xl font-bold ${gap >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
 {currentAverage > 0 ? `${gap >= 0 ? '+' : ''}${gap}%` : '—'}
 </div>
 </div>
 <div>
 <span className="text-xs text-white/40">Critical Line</span>
 <div className="text-2xl font-bold text-rose-500/60">
 {criticalThreshold}%
 </div>
 </div>
 </div>
 </div>
 <div className="text-right sm:text-left">
 <span className="text-xs text-white/40">Mid-semester Target</span>
 <div className="text-lg font-bold text-white">
 {state.profile.midSemesterTarget || 75}%
 </div>
 <span className="text-[10px] text-white/30">(30+/40)</span>
 </div>
 </div>

 {/* Progress bar to target */}
 {currentAverage > 0 && (
 <div className="mt-3">
 <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
 <div
 className="h-full rounded-full transition-all duration-500"
 style={{
 width: `${Math.min(100, (currentAverage / 100) * 100)}%`,
 backgroundColor: gap >= 0 ? '#22c55e' : '#ef4444',
 }}
 />
 </div>
 <div className="flex justify-between text-[10px] text-white/30 mt-1">
 <span>0%</span>
 <span>Target: {target}%</span>
 <span>100%</span>
 </div>
 </div>
 )}
 </div>
 );
 };

 // ============================================================
 // 5. SEMESTER PHASE TRACKER
 // ============================================================

 const SemesterPhase: React.FC = () => {
 const totalWeeks = state.semester.totalWeeks || 12;
 const currentWeek = state.semester.currentWeek || 1;
 const progress = Math.round((currentWeek / totalWeeks) * 100);

 // Determine phase
 let phase: string;
 let phaseColor: string;
 let phaseEmoji: string;
 let phaseDescription: string;

 if (currentWeek <= 2) {
 phase = 'PHASE 1 — Foundation';
 phaseColor = 'text-blue-400';
 phaseEmoji = '';
 phaseDescription = 'Building foundations, entering modules';
 } else if (currentWeek <= 4) {
 phase = 'PHASE 2 — Identify Weaknesses';
 phaseColor = 'text-amber-400';
 phaseEmoji = '';
 phaseDescription = 'Tracking performance, closing gaps';
 } else if (currentWeek <= 6) {
 phase = 'PHASE 3 — Consolidation';
 phaseColor = 'text-orange-400';
 phaseEmoji = '';
 phaseDescription = 'Intensive practice, past questions';
 } else if (currentWeek <= 7) {
 phase = 'PHASE 4 — Mid-Semester Prep';
 phaseColor = 'text-rose-400';
 phaseEmoji = '';
 phaseDescription = ' TARGET: 30+/40';
 } else if (currentWeek <= 9) {
 phase = 'PHASE 5 — Post-MidSem';
 phaseColor = 'text-emerald-400';
 phaseEmoji = '';
 phaseDescription = 'Analyze results, protect trajectory';
 } else {
 phase = 'PHASE 6 — Finals Push';
 phaseColor = 'text-purple-400';
 phaseEmoji = '';
 phaseDescription = 'Push everything toward 75%+';
 }

 return (
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-4">
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
 <div>
 <span className={`text-xs font-bold uppercase tracking-wider ${phaseColor}`}>
 {phaseEmoji} {phase}
 </span>
 <p className="text-xs text-white/40 mt-0.5">{phaseDescription}</p>
 </div>
 <div className="text-right sm:text-left">
 <span className="text-xs text-white/40">Week {currentWeek} of {totalWeeks}</span>
 <div className="w-24 bg-white/5 rounded-full h-1.5 mt-1 overflow-hidden">
 <div
 className="bg-white/40 h-full rounded-full transition-all duration-300"
 style={{ width: `${progress}%` }}
 />
 </div>
 </div>
 </div>
 </div>
 );
 };

 // ============================================================
 // RENDER
 // ============================================================

 return (
 <div className="space-y-6 max-w-6xl mx-auto pb-16">

 {/* ============================================================
 SECTION 1: GREETING + QUICK STATS
 ============================================================ */}
 <div className="bg-[#141414] border border-[#1a1a1a] text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
 <div className="relative z-10">
 <div className="flex items-center gap-2 text-white/40 text-xs font-semibold uppercase tracking-wider mb-1">
 <Sparkles className="w-3.5 h-3.5" />
 <span>
 {state.semester.name || 'No semester set'} · Week {state.semester.currentWeek || '?'} of {state.semester.totalWeeks || '?'}
 </span>
 </div>
 <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
 Good {getGreeting()}, {state.profile.name || 'Student'}
 </h1>
 <p className="text-sm text-white/40 mt-1 flex items-center gap-2">
 <Calendar className="w-4 h-4" />
 <span>{today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
 </p>
 </div>

 {/* Quick stats */}
 <div className="relative z-10 flex flex-wrap gap-3 mt-4">
 <div className="px-4 py-2 bg-white/5 rounded-xl border border-white/5 text-center min-w-[80px]">
 <span className="block text-xl font-bold">{todayClasses.length}</span>
 <span className="text-[10px] text-white/40 uppercase font-semibold">Classes Today</span>
 </div>
 <div className="px-4 py-2 bg-white/5 rounded-xl border border-white/5 text-center min-w-[80px]">
 <span className="block text-xl font-bold text-amber-400">{urgentTopics.length}</span>
 <span className="text-[10px] text-white/40 uppercase font-semibold">Due Today</span>
 </div>
 <div className="px-4 py-2 bg-white/5 rounded-xl border border-white/5 text-center min-w-[80px]">
 <span className="block text-xl font-bold text-emerald-400">{summary.mastered}</span>
 <span className="text-[10px] text-white/40 uppercase font-semibold">Mastered</span>
 </div>
 <div className="px-4 py-2 bg-white/5 rounded-xl border border-white/5 text-center min-w-[80px]">
 <span className="block text-xl font-bold text-orange-400">{studyStreak}</span>
 <span className="text-[10px] text-white/40 uppercase font-semibold">Day Streak</span>
 </div>
 </div>
 </div>

 {/* ============================================================
 SECTION 2: ACADEMIC RADAR
 ============================================================ */}
 <AcademicRadar />

 {/* ============================================================
 SECTION 3: SEMESTER PHASE
 ============================================================ */}
 <SemesterPhase />

 {/* ============================================================
 SECTION 4: CLASS REMINDER BANNER
 ============================================================ */}
 {showReminder && reminderClass && (
 <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-center justify-between gap-4 animate-in slide-in-from-top duration-300">
 <div className="flex items-center gap-3">
 <div className="p-2 bg-amber-500/20 rounded-xl">
 <Bell className="w-5 h-5 text-amber-400 animate-bounce" />
 </div>
 <div>
 <p className="text-sm font-bold text-amber-400">
 Class in {state.profile.reminderMinutes} minutes!
 </p>
 <p className="text-xs text-amber-400/60">
 {reminderClass.lectureName} · {reminderClass.venue} · {reminderClass.lecturer || moduleMap.get(reminderClass.moduleId)?.lecturer || 'TBA'}
 </p>
 </div>
 </div>
 <button
 onClick={() => {
 setShowReminder(false);
 setActiveTab('syllabus');
 }}
 className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
 >
 <BookOpen className="w-3.5 h-3.5" />
 <span>Pre-study Topics</span>
 </button>
 </div>
 )}

 {/* ============================================================
 SECTION 5: TODAY'S CLASSES
 ============================================================ */}
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-5 sm:p-6">
 <div className="flex items-center justify-between mb-4">
 <div>
 <h2 className="text-lg font-bold text-white"> Today's Classes</h2>
 <p className="text-xs text-white/40">
 {todayClasses.length === 0 ? 'No classes scheduled today' : `${todayClasses.length} classes scheduled`}
 </p>
 </div>
 <button
 onClick={() => setActiveTab('syllabus')}
 className="text-xs text-white/40 font-semibold hover:text-white transition-colors flex items-center gap-1"
 >
 Manage Schedule <ChevronRight className="w-3.5 h-3.5" />
 </button>
 </div>

 {todayClasses.length === 0 ? (
 <div className="p-8 text-center bg-white/5 rounded-xl border border-white/5">
 <p className="text-sm text-white/40">No classes today! </p>
 <p className="text-xs text-white/20 mt-1">Use this time to catch up on reviews</p>
 </div>
 ) : (
 <div className="space-y-3">
 {todayClasses.map((slot) => {
 const mod = moduleMap.get(slot.moduleId);
 return (
 <div
 key={slot.id}
 className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/5 hover:border-white/20 transition-all"
 >
 {/* Time */}
 <div className="min-w-[100px]">
 <span className="font-mono text-sm font-bold text-white/60">
 {slot.startTime} – {slot.endTime}
 </span>
 </div>

 {/* Class Info */}
 <div className="flex-1">
 <div className="flex items-center gap-2 flex-wrap">
 <span
 className="px-2 py-0.5 rounded text-[10px] font-bold text-black"
 style={{ backgroundColor: mod?.color || '#ffffff' }}
 >
 {mod?.code || 'MOD'}
 </span>
 <span className="font-bold text-white">
 {slot.lectureName}
 </span>
 </div>
 <div className="flex items-center gap-3 text-xs text-white/40 mt-1 flex-wrap">
 <span className="flex items-center gap-1">
 <MapPin className="w-3.5 h-3.5" />
 {slot.venue}
 </span>
 <span className="flex items-center gap-1">
 <GraduationCap className="w-3.5 h-3.5" />
 {slot.lecturer || mod?.lecturer || 'TBA'}
 </span>
 <span className="flex items-center gap-1">
 <BookOpen className="w-3.5 h-3.5" />
 {mod?.name}
 </span>
 </div>
 </div>

 {/* Action */}
 <button
 onClick={() => {
 const weakTopic = state.topics.find(
 (t) => t.moduleId === slot.moduleId && (t.mastery === 'weak' || t.mastery === 'not_started')
 );
 if (weakTopic) {
 startTimer(weakTopic.id, 45);
 } else {
 setActiveTab('syllabus');
 }
 }}
 className="px-4 py-2 bg-white hover:bg-white/90 text-black text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 shrink-0 transition-colors"
 >
 <Play className="w-3.5 h-3.5" />
 <span>Study</span>
 </button>
 </div>
 );
 })}
 </div>
 )}
 </div>

 {/* ============================================================
 SECTION 6: WHAT YOU'RE BEHIND ON
 ============================================================ */}
 {problemTopics.length > 0 && (
 <div className="bg-[#141414] border border-rose-500/20 rounded-2xl p-5 sm:p-6">
 <div className="flex items-center gap-2 mb-4">
 <AlertCircle className="w-5 h-5 text-rose-400" />
 <h2 className="text-lg font-bold text-white"> What You're Behind On Today</h2>
 <span className="ml-auto text-xs text-rose-400 font-semibold">
 {problemTopics.length} topics need attention
 </span>
 </div>

 <div className="space-y-3">
 {problemTopics.map((topic) => {
 const mod = moduleMap.get(topic.moduleId);
 const isReviewDue = topic.nextReview && topic.nextReview <= currentDateStr;

 return (
 <div
 key={topic.id}
 className="p-4 border border-rose-500/20 rounded-xl bg-rose-500/5 hover:border-rose-500/40 transition-all"
 >
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
 <div>
 <div className="flex items-center gap-2 flex-wrap">
 <span
 className="px-2 py-0.5 rounded text-[10px] font-bold text-black"
 style={{ backgroundColor: mod?.color || '#ffffff' }}
 >
 {mod?.code}
 </span>
 <span className="font-bold text-sm text-white">
 {topic.name}
 </span>
 {isReviewDue && (
 <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded-md">
 Review Overdue
 </span>
 )}
 {topic.mastery === 'weak' && (
 <span className="px-2 py-0.5 bg-rose-500/20 text-rose-400 text-[10px] font-bold rounded-md">
 Weak
 </span>
 )}
 </div>

 {topic.problem && (
 <p className="text-xs text-white/60 mt-1.5 border-l-2 border-rose-400 pl-3">
 <span className="font-semibold">Last issue:</span> {topic.problem}
 </p>
 )}

 {topic.keyConcepts && topic.keyConcepts.length > 0 && (
 <div className="flex flex-wrap gap-1 mt-1.5">
 {topic.keyConcepts.slice(0, 3).map((concept, idx) => (
 <span
 key={idx}
 className="px-2 py-0.5 bg-white/5 text-white/40 rounded text-[10px]"
 >
 {concept}
 </span>
 ))}
 {topic.keyConcepts.length > 3 && (
 <span className="text-[10px] text-white/20">+{topic.keyConcepts.length - 3} more</span>
 )}
 </div>
 )}
 </div>

 <div className="flex items-center gap-2 shrink-0">
 <button
 onClick={() => startTimer(topic.id, 45)}
 className="px-4 py-2 bg-white hover:bg-white/90 text-black text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
 >
 <Play className="w-3.5 h-3.5" />
 <span>Study Now</span>
 </button>
 <button
 onClick={() => setActiveTab('syllabus')}
 className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white/60 text-xs font-semibold rounded-lg transition-colors"
 >
 View Topic
 </button>
 </div>
 </div>
 </div>
 );
 })}
 </div>
 </div>
 )}

 {/* ============================================================
 SECTION 7: COUNTDOWN TO DEADLINES
 ============================================================ */}
 {upcomingAssessments.length > 0 && (
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-5 sm:p-6">
 <div className="flex items-center gap-2 mb-4">
 <Clock className="w-5 h-5 text-white/40" />
 <h2 className="text-lg font-bold text-white"> Countdown to Deadlines</h2>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
 {upcomingAssessments.map((assessment) => {
 const mod = moduleMap.get(assessment.moduleId);
 const daysUntil = Math.ceil(
 (new Date(assessment.date).getTime() - new Date(currentDateStr).getTime()) / (1000 * 60 * 60 * 24)
 );

 let urgency = 'text-white/40';
 let bg = 'bg-white/5';
 let border = 'border-white/5';

 if (daysUntil <= 3) {
 urgency = 'text-rose-400 font-bold';
 bg = 'bg-rose-500/10';
 border = 'border-rose-500/20';
 } else if (daysUntil <= 7) {
 urgency = 'text-amber-400 font-bold';
 bg = 'bg-amber-500/10';
 border = 'border-amber-500/20';
 }

 return (
 <div
 key={assessment.id}
 className={`p-4 rounded-xl border ${bg} ${border} transition-all`}
 >
 <div className="flex items-center justify-between">
 <span
 className="px-2 py-0.5 rounded text-[10px] font-bold text-black"
 style={{ backgroundColor: mod?.color || '#ffffff' }}
 >
 {mod?.code}
 </span>
 <span className={`text-sm font-mono font-bold ${urgency}`}>
 {daysUntil === 0 ? ' TODAY!' : daysUntil < 0 ? ' Done' : `${daysUntil} days`}
 </span>
 </div>
 <p className="font-bold text-sm text-white mt-1.5">
 {assessment.title}
 </p>
 <p className="text-xs text-white/40">
 {assessment.type} · {assessment.weight}% of grade
 </p>
 {assessment.notes && (
 <p className="text-[10px] text-white/30 mt-1 truncate">
 {assessment.notes}
 </p>
 )}
 </div>
 );
 })}
 </div>
 </div>
 )}

 {/* ============================================================
 SECTION 8: GRADE CALCULATOR
 ============================================================ */}
 {state.modules.length > 0 && (
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-5 sm:p-6">
 <div className="flex items-center gap-2 mb-4">
 <Target className="w-5 h-5 text-white/40" />
 <h2 className="text-lg font-bold text-white"> Grade Target Calculator</h2>
 <span className="ml-auto text-xs text-white/40">
 Avg: {semesterOverall.averageCurrentCoursework || '—'}% ·
 Target: {state.profile.targetGrade || 75}%
 </span>
 </div>

 <div className="space-y-4">
 {gradeProjections.map((proj) => {
 const mod = state.modules.find((m) => m.id === proj.moduleId);
 const isComplete = proj.totalWeightRemaining === 0;

 return (
 <div
 key={proj.moduleId}
 className="p-4 bg-white/5 rounded-xl border border-white/5"
 >
 <div className="flex items-center justify-between mb-3">
 <div className="flex items-center gap-2">
 <span
 className="px-2 py-0.5 rounded text-[10px] font-bold text-black"
 style={{ backgroundColor: mod?.color || '#ffffff' }}
 >
 {mod?.code}
 </span>
 <span className="font-bold text-sm text-white">
 {mod?.name}
 </span>
 </div>
 <span className="text-xs font-mono font-bold text-white/60">
 Target: {proj.targetGrade}%
 </span>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
 <div>
 <span className="text-[10px] text-white/40 uppercase font-semibold">Earned So Far</span>
 <div className="font-bold text-white">
 {proj.totalWeightGraded > 0 ? `${proj.earnedMarksWeighted}%` : '—'}
 </div>
 <span className="text-[10px] text-white/20">
 {proj.totalWeightGraded}% of grade graded
 </span>
 </div>

 <div>
 <span className="text-[10px] text-white/40 uppercase font-semibold">Remaining</span>
 <div className="font-bold text-white">
 {isComplete ? ' Complete' : `${proj.totalWeightRemaining}%`}
 </div>
 <span className="text-[10px] text-white/20">
 {isComplete ? 'All assessments done' : 'Still to be assessed'}
 </span>
 </div>

 <div>
 <span className="text-[10px] text-white/40 uppercase font-semibold">Need on Final</span>
 <div className={`font-bold ${
 proj.requiredExamScorePercentage !== null
 ? proj.requiredExamScorePercentage > 80
 ? 'text-rose-400'
 : proj.requiredExamScorePercentage > 60
 ? 'text-amber-400'
 : 'text-emerald-400'
 : 'text-white/40'
 }`}>
 {proj.requiredExamScorePercentage !== null
 ? `${proj.requiredExamScorePercentage}%`
 : isComplete
 ? ' Done!'
 : '—'}
 </div>
 <span className="text-[10px] text-white/20">
 {proj.isAchievable
 ? ' Achievable'
 : proj.requiredExamScorePercentage !== null
 ? ' Need >100%'
 : ''}
 </span>
 </div>
 </div>

 {/* WHAT IF Simulator */}
 {!isComplete && proj.totalWeightRemaining > 0 && (
 <div className="mt-3 pt-3 border-t border-white/5">
 <div className="flex items-center gap-4 flex-wrap">
 <span className="text-[10px] text-white/40 font-semibold uppercase">What if final =</span>
 <div className="flex items-center gap-2">
 <input
 type="range"
 min={0}
 max={100}
 value={simulatedScores[proj.moduleId] || 70}
 onChange={(e) => {
 setSimulatedScores((prev) => ({
 ...prev,
 [proj.moduleId]: Number(e.target.value),
 }));
 }}
 className="w-32 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-white"
 />
 <span className="font-mono font-bold text-sm text-white/60 min-w-[36px]">
 {simulatedScores[proj.moduleId] || 70}%
 </span>
 </div>
 <span className="text-[10px] text-white/40">→</span>
 <div>
 <span className="text-[10px] text-white/40 font-semibold">Final grade:</span>
 <span className="font-mono font-bold text-sm text-white ml-1">
 {getSimulatedFinal(proj.moduleId, simulatedScores[proj.moduleId] || 70)}%
 </span>
 </div>
 </div>
 </div>
 )}
 </div>
 );
 })}
 </div>
 </div>
 )}

 {/* ============================================================
 SECTION 9: STUDY OVERVIEW
 ============================================================ */}
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-5 sm:p-6">
 <div className="flex items-center gap-2 mb-4">
 <BookOpen className="w-5 h-5 text-white/40" />
 <h2 className="text-lg font-bold text-white"> Study Overview</h2>
 </div>

 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
 <div className="p-3 bg-white/5 rounded-xl text-center">
 <span className="block text-xl font-bold text-rose-400">{summary.weak}</span>
 <span className="text-[10px] text-white/40">Weak Topics</span>
 </div>
 <div className="p-3 bg-white/5 rounded-xl text-center">
 <span className="block text-xl font-bold text-amber-400">{summary.dueToday + summary.overdue}</span>
 <span className="text-[10px] text-white/40">Need Review</span>
 </div>
 <div className="p-3 bg-white/5 rounded-xl text-center">
 <span className="block text-xl font-bold text-emerald-400">{summary.mastered}</span>
 <span className="text-[10px] text-white/40">Mastered</span>
 </div>
 <div className="p-3 bg-white/5 rounded-xl text-center">
 <span className="block text-xl font-bold text-white/60">{state.studySessions.length}</span>
 <span className="text-[10px] text-white/40">Study Sessions</span>
 </div>
 </div>

 {/* Quick action */}
 <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
 <span className="text-xs text-white/40">
 {summary.hasUrgentTasks
 ? ` ${summary.overdue + summary.dueToday} topics need immediate attention`
 : ' All caught up! Keep up the good work!'}
 </span>
 <button
 onClick={() => setActiveTab('study')}
 className="px-4 py-2 bg-white hover:bg-white/90 text-black text-xs font-semibold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
 >
 <Clock className="w-3.5 h-3.5" />
 <span>Go to Study</span>
 </button>
 </div>
 </div>

 </div>
 );
};

// ============================================================
// HELPERS
// ============================================================

function getGreeting(): string {
 const hour = new Date().getHours();
 if (hour < 12) return 'morning';
 if (hour < 17) return 'afternoon';
 return 'evening';
}

function calculateStudyStreak(
 studySessions: { date: string }[],
 currentDateStr: string
): number {
 if (studySessions.length === 0) return 0;

 const studyDates = Array.from(
 new Set(studySessions.map((s) => s.date.split('T')[0]))
 ).sort().reverse();

 if (studyDates.length === 0) return 0;

 let streak = 0;
 const current = new Date(currentDateStr);
 const todayStr = currentDateStr;
 const yesterday = new Date(current);
 yesterday.setDate(yesterday.getDate() - 1);
 const yesterdayStr = yesterday.toISOString().split('T')[0];

 const firstDate = studyDates[0];
 if (firstDate !== todayStr && firstDate !== yesterdayStr) {
 return 0;
 }

 let checkDate = new Date(firstDate);
 for (const dateStr of studyDates) {
 const dStr = checkDate.toISOString().split('T')[0];
 if (dateStr === dStr) {
 streak++;
 checkDate.setDate(checkDate.getDate() - 1);
 } else {
 break;
 }
 }

 return streak;
}