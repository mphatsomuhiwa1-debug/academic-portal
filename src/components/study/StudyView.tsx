import React, { useState, useEffect } from 'react';
import { useAcademic } from '../../context/AcademicContext';
import {
 Clock,
 Play,
 Pause,
 Square,
 BookOpen,
 History,
 CheckCircle2,
 Sparkles,
 Flame,
 ChevronRight,
} from 'lucide-react';
import type { UnderstandingRating } from '../../types';
import { getRecommendedStudyOrder } from '../../services/spacedRepetition';

// ============================================================
// STUDY VIEW — Focus Timer & Session Logger
// ============================================================

export const StudyView: React.FC = () => {
 const {
 state,
 activeTimer,
 startTimer,
 pauseTimer,
 resumeTimer,
 stopTimer,
 completingSessionData,
 closeCompletionDialog,
 finalizeStudySession,
 } = useAcademic();

 const [selectedTopicId, setSelectedTopicId] = useState<string>(
 state.topics.length > 0 ? state.topics[0].id : ''
 );
 const [customDuration, setCustomDuration] = useState<number>(45);
 const [showHistory, setShowHistory] = useState(true);
 const [sessionNotes, setSessionNotes] = useState('');

 // ============================================================
 // HELPERS
 // ============================================================

 const formatTimer = (totalSecs: number) => {
 const mins = Math.floor(totalSecs / 60);
 const secs = totalSecs % 60;
 return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
 };

 const timerPct = activeTimer
 ? Math.round(((activeTimer.totalSeconds - activeTimer.remainingSeconds) / activeTimer.totalSeconds) * 100)
 : 0;

 const selectedTopic = state.topics.find((t) => t.id === (activeTimer?.topicId || selectedTopicId));
 const selectedModule = selectedTopic
 ? state.modules.find((m) => m.id === selectedTopic.moduleId)
 : null;

 // ============================================================
 // RECOMMENDED ORDER (What to study next)
 // ============================================================

 const recommendedTopics = getRecommendedStudyOrder(state.topics, new Date().toISOString().split('T')[0]);
 const urgentTopics = recommendedTopics.filter((t) => {
 const isDue = t.nextReview && t.nextReview <= new Date().toISOString().split('T')[0];
 return isDue || t.mastery === 'weak' || t.mastery === 'not_started';
 });

 // ============================================================
 // STUDY STATS
 // ============================================================

 const totalMinutes = state.studySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
 const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
 const sessionsThisWeek = state.studySessions.filter((s) => {
 const sessionDate = new Date(s.date);
 const now = new Date();
 const weekAgo = new Date(now);
 weekAgo.setDate(weekAgo.getDate() - 7);
 return sessionDate >= weekAgo;
 }).length;

 // ============================================================
 // HANDLERS
 // ============================================================

 const handleStartPreset = (mins: number) => {
 if (!selectedTopicId) {
 alert('Please select a topic to study');
 return;
 }
 setCustomDuration(mins);
 startTimer(selectedTopicId, mins);
 };

 // Auto-select a recommended topic if none selected
 useEffect(() => {
 if (!selectedTopicId && recommendedTopics.length > 0) {
 setSelectedTopicId(recommendedTopics[0].id);
 }
 }, [recommendedTopics, selectedTopicId]);

 // ============================================================
 // RENDER
 // ============================================================

 return (
 <div className="space-y-6 max-w-6xl mx-auto pb-16">

 {/* ============================================================
 HEADER
 ============================================================ */}
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
 <div>
 <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
 Focused Study Sessions
 </h1>
 <p className="text-xs sm:text-sm text-white/30">
 Pomodoro timer with automatic mastery tracking and session logging
 </p>
 </div>

 <div className="flex items-center gap-3 text-xs text-white/30">
 <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 rounded-lg border border-white/5">
 <Clock className="w-3.5 h-3.5" />
 <span className="font-semibold text-white/60">{totalHours}h</span>
 <span>total</span>
 </div>
 <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 rounded-lg border border-white/5">
 <Flame className="w-3.5 h-3.5 text-orange-400" />
 <span className="font-semibold text-white/60">{sessionsThisWeek}</span>
 <span>this week</span>
 </div>
 <button
 onClick={() => setShowHistory(!showHistory)}
 className="px-3 py-1.5 bg-white/5 rounded-lg border border-white/5 text-white/40 hover:text-white hover:bg-white/10 transition-colors"
 >
 <History className="w-4 h-4" />
 </button>
 </div>
 </div>

 {/* ============================================================
 MAIN TIMER SECTION
 ============================================================ */}
 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

 {/* LEFT: Timer & Controls (spans 2) */}
 <div className="lg:col-span-2">
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-6 sm:p-8">

 {/* Topic Selector */}
 {!activeTimer && (
 <div className="mb-6">
 <label className="block text-xs font-semibold text-white/40 mb-1.5">
 What are you studying?
 </label>
 <select
 value={selectedTopicId}
 onChange={(e) => setSelectedTopicId(e.target.value)}
 className="w-full px-3.5 py-2.5 bg-black border border-[#1a1a1a] rounded-xl text-xs sm:text-sm font-semibold text-white focus:outline-hidden focus:border-white/40"
 >
 {recommendedTopics.length === 0 && (
 <option value="">No topics yet — add some first!</option>
 )}
 {recommendedTopics.map((t) => {
 const mod = state.modules.find((m) => m.id === t.moduleId);
 const isUrgent = urgentTopics.some((u) => u.id === t.id);
 return (
 <option key={t.id} value={t.id}>
 {isUrgent ? ' ' : ''}[{mod?.code}] {t.name} ({t.mastery.replace('_', ' ')})
 </option>
 );
 })}
 </select>

 {/* Quick recommendation */}
 {urgentTopics.length > 0 && !activeTimer && (
 <div className="mt-2 p-2 bg-amber-500/10 rounded-lg border border-amber-500/20">
 <p className="text-xs text-amber-400">
 <span className="font-semibold">{urgentTopics.length} topics</span> need your attention right now
 </p>
 </div>
 )}
 </div>
 )}

 {/* Big Timer Display */}
 <div className="text-center py-6 sm:py-10 bg-black/50 rounded-2xl border border-[#1a1a1a]">
 <div className="font-mono text-5xl sm:text-7xl font-extrabold tracking-tight text-white">
 {activeTimer ? formatTimer(activeTimer.remainingSeconds) : `${customDuration}:00`}
 </div>

 <div className="mt-3 flex items-center justify-center gap-2">
 <span
 className="px-2 py-0.5 rounded text-xs font-bold text-black"
 style={{ backgroundColor: selectedModule?.color || '#ffffff' }}
 >
 {selectedModule?.code || '—'}
 </span>
 <span className="text-sm font-semibold text-white/60">
 {selectedTopic?.name || 'Select a topic'}
 </span>
 </div>

 {activeTimer && (
 <div className="max-w-xs mx-auto mt-4 px-4">
 <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
 <div
 className="bg-white/60 h-full rounded-full transition-all duration-300"
 style={{ width: `${timerPct}%` }}
 />
 </div>
 <span className="text-[10px] text-white/20 mt-1 block">
 {timerPct}% completed
 </span>
 </div>
 )}
 </div>

 {/* Controls */}
 <div className="mt-6 space-y-4">
 {activeTimer ? (
 <div className="flex items-center justify-center gap-3 flex-wrap">
 {activeTimer.isRunning ? (
 <button
 onClick={pauseTimer}
 className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-sm flex items-center gap-2 transition-all border border-white/10"
 >
 <Pause className="w-4 h-4" />
 <span>Pause</span>
 </button>
 ) : (
 <button
 onClick={resumeTimer}
 className="px-6 py-3 bg-white hover:bg-white/90 text-black font-bold rounded-xl text-sm flex items-center gap-2 transition-all shadow-xs"
 >
 <Play className="w-4 h-4" />
 <span>Resume</span>
 </button>
 )}

 <button
 onClick={() => stopTimer(true)}
 className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-sm flex items-center gap-2 transition-all shadow-xs"
 >
 <CheckCircle2 className="w-4 h-4" />
 <span>Finish & Log</span>
 </button>

 <button
 onClick={() => stopTimer(false)}
 className="px-4 py-3 text-white/30 hover:bg-white/5 rounded-xl text-sm font-semibold transition-colors"
 >
 <Square className="w-4 h-4" />
 </button>
 </div>
 ) : (
 <div>
 <span className="block text-xs font-semibold text-white/40 mb-2">
 Choose Duration:
 </span>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
 {[25, 45, 60, 90].map((mins) => (
 <button
 key={mins}
 onClick={() => handleStartPreset(mins)}
 className={`py-3 px-3 rounded-xl border text-xs font-bold transition-all flex flex-col items-center justify-center gap-1 ${
 customDuration === mins && !activeTimer
 ? 'bg-white text-black border-white shadow-xs'
 : 'bg-white/5 text-white/60 border-white/5 hover:bg-white/10 hover:text-white'
 }`}
 >
 <span className="text-sm">{mins} min</span>
 <span className="text-[10px] opacity-60">
 {mins === 25 ? ' Pomodoro' : mins === 45 ? ' Standard' : mins === 60 ? ' Deep' : ' Marathon'}
 </span>
 </button>
 ))}
 </div>
 </div>
 )}
 </div>
 </div>
 </div>

 {/* RIGHT: Topic Details & Quick Actions */}
 <div className="space-y-4">
 {/* Topic Details */}
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-5">
 <div className="flex items-center gap-2 pb-3 border-b border-[#1a1a1a]">
 <BookOpen className="w-4 h-4 text-white/40" />
 <h3 className="text-sm font-bold text-white">
 Topic Details
 </h3>
 </div>

 {selectedTopic ? (
 <div className="mt-4 space-y-4 text-xs">
 <div>
 <h4 className="font-bold text-sm text-white">
 {selectedTopic.name}
 </h4>
 <p className="text-white/30 text-[11px] mt-0.5">
 {selectedModule?.name} · {selectedModule?.code}
 </p>
 </div>

 {/* Mastery */}
 <div>
 <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-1.5">
 Current Mastery
 </span>
 <div className="flex items-center gap-2">
 <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
 selectedTopic.mastery === 'confident' ? 'bg-emerald-500/20 text-emerald-400' :
 selectedTopic.mastery === 'good' ? 'bg-yellow-500/20 text-yellow-400' :
 selectedTopic.mastery === 'developing' ? 'bg-amber-500/20 text-amber-400' :
 selectedTopic.mastery === 'weak' ? 'bg-rose-500/20 text-rose-400' :
 'bg-white/5 text-white/40'
 }`}>
 {selectedTopic.mastery === 'confident' ? ' Confident' :
 selectedTopic.mastery === 'good' ? ' Good' :
 selectedTopic.mastery === 'developing' ? ' Developing' :
 selectedTopic.mastery === 'weak' ? ' Weak' :
 ' Not Started'}
 </span>
 <span className="text-[10px] text-white/20">
 Updates after you complete a session
 </span>
 </div>
 </div>

 {/* Problem */}
 {selectedTopic.problem && (
 <div>
 <span className="text-[10px] font-bold text-rose-400/60 uppercase tracking-wider block mb-1.5">
 Your Problem
 </span>
 <p className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 text-xs">
 {selectedTopic.problem}
 </p>
 </div>
 )}

 {/* Key Concepts */}
 {selectedTopic.keyConcepts && selectedTopic.keyConcepts.length > 0 && (
 <div>
 <span className="text-[10px] font-bold text-white/30 uppercase tracking-wider block mb-1.5">
 Key Concepts
 </span>
 <div className="flex flex-wrap gap-1">
 {selectedTopic.keyConcepts.map((k, i) => (
 <span
 key={i}
 className="px-2 py-0.5 bg-white/5 text-white/60 rounded-md text-[11px] font-medium"
 >
 {k}
 </span>
 ))}
 </div>
 </div>
 )}

 {/* Review Schedule */}
 <div className="pt-2 border-t border-[#1a1a1a]">
 <div className="flex justify-between text-[11px]">
 <span className="text-white/30">Next review:</span>
 <span className={`font-semibold ${
 selectedTopic.nextReview && selectedTopic.nextReview <= new Date().toISOString().split('T')[0]
 ? 'text-rose-400'
 : 'text-white/60'
 }`}>
 {selectedTopic.nextReview || 'Not set'}
 </span>
 </div>
 {selectedTopic.lastStudied && (
 <div className="flex justify-between text-[11px] mt-0.5">
 <span className="text-white/30">Last studied:</span>
 <span className="text-white/40">
 {selectedTopic.lastStudied}
 </span>
 </div>
 )}
 </div>
 </div>
 ) : (
 <div className="py-8 text-center text-xs text-white/30">
 {state.topics.length === 0
 ? 'Add topics in the Syllabus tab first!'
 : 'Select a topic above'}
 </div>
 )}
 </div>

 {/* Quick Actions */}
 {selectedTopic && !activeTimer && (
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-4">
 <h4 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2">
 Quick Actions
 </h4>
 <div className="space-y-2">
 <button
 onClick={() => handleStartPreset(15)}
 className="w-full px-3 py-2 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-lg text-xs font-semibold flex items-center justify-between transition-colors"
 >
 <span> Quick Review (15 min)</span>
 <ChevronRight className="w-3.5 h-3.5" />
 </button>
 <button
 onClick={() => handleStartPreset(45)}
 className="w-full px-3 py-2 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white rounded-lg text-xs font-semibold flex items-center justify-between transition-colors"
 >
 <span> Deep Study (45 min)</span>
 <ChevronRight className="w-3.5 h-3.5" />
 </button>
 </div>
 </div>
 )}
 </div>
 </div>

 {/* ============================================================
 STUDY HISTORY
 ============================================================ */}
 {showHistory && (
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-5">
 <div className="flex items-center justify-between pb-3 border-b border-[#1a1a1a]">
 <div className="flex items-center gap-2">
 <History className="w-5 h-5 text-white/40" />
 <h3 className="text-base font-bold text-white">
 Study History ({state.studySessions.length} sessions)
 </h3>
 </div>
 <span className="text-xs text-white/30">
 {totalMinutes} minutes total
 </span>
 </div>

 {state.studySessions.length === 0 ? (
 <div className="py-10 text-center text-xs text-white/30 bg-black/30 rounded-xl mt-4">
 <Sparkles className="w-8 h-8 text-white/10 mx-auto mb-2" />
 <p>No study sessions logged yet.</p>
 <p className="text-[11px] text-white/20">Complete a session above to start tracking!</p>
 </div>
 ) : (
 <div className="overflow-x-auto mt-4">
 <table className="w-full text-left text-xs border-collapse">
 <thead>
 <tr className="border-b border-[#1a1a1a] text-white/30 uppercase text-[10px] tracking-wider">
 <th className="py-2.5 px-3">Date</th>
 <th className="py-2.5 px-3">Topic</th>
 <th className="py-2.5 px-3">Module</th>
 <th className="py-2.5 px-3">Duration</th>
 <th className="py-2.5 px-3">Understanding</th>
 <th className="py-2.5 px-3">Notes</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-[#1a1a1a]">
 {state.studySessions.map((session) => {
 const topic = state.topics.find((t) => t.id === session.topicId);
 const mod = state.modules.find((m) => m.id === session.moduleId);
 const formattedDate = new Date(session.date).toLocaleDateString('en-GB', {
 day: 'numeric',
 month: 'short',
 hour: '2-digit',
 minute: '2-digit',
 });

 const understandingLabels: Record<UnderstandingRating, { label: string; color: string }> = {
 weak: { label: ' Weak', color: 'bg-rose-500/20 text-rose-400' },
 partial: { label: ' Partial', color: 'bg-amber-500/20 text-amber-400' },
 good: { label: ' Good', color: 'bg-yellow-500/20 text-yellow-400' },
 confident: { label: ' Confident', color: 'bg-emerald-500/20 text-emerald-400' },
 };

 const u = understandingLabels[session.understanding] || understandingLabels.partial;

 return (
 <tr key={session.id} className="hover:bg-white/5">
 <td className="py-2.5 px-3 font-mono text-white/30 whitespace-nowrap">
 {formattedDate}
 </td>
 <td className="py-2.5 px-3 font-bold text-white">
 {topic?.name || 'Unknown Topic'}
 </td>
 <td className="py-2.5 px-3">
 <span
 className="px-2 py-0.5 rounded text-[10px] font-bold text-black"
 style={{ backgroundColor: mod?.color || '#ffffff' }}
 >
 {mod?.code || 'MOD'}
 </span>
 </td>
 <td className="py-2.5 px-3 font-semibold text-white/60">
 {session.durationMinutes} min
 </td>
 <td className="py-2.5 px-3">
 <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${u.color}`}>
 {u.label}
 </span>
 </td>
 <td className="py-2.5 px-3 text-white/30 max-w-xs truncate">
 {session.notes || '—'}
 </td>
 </tr>
 );
 })}
 </tbody>
 </table>
 </div>
 )}
 </div>
 )}

 {/* ============================================================
 COMPLETION MODAL
 ============================================================ */}
 {completingSessionData && (
 <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
 <div className="text-center space-y-1">
 <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center font-bold text-2xl mb-2">

 </div>
 <h3 className="text-lg font-bold text-white">
 Session Complete!
 </h3>
 <p className="text-xs text-white/40">
 You studied <b className="text-white">
 {state.topics.find((t) => t.id === completingSessionData.topicId)?.name}
 </b> for {completingSessionData.durationMinutes} minutes.
 </p>
 </div>

 {/* Notes input */}
 <div>
 <label className="block text-xs font-semibold text-white/40 mb-1.5">
 Quick notes (optional)
 </label>
 <input
 type="text"
 value={sessionNotes}
 onChange={(e) => setSessionNotes(e.target.value)}
 placeholder="e.g. Struggled with MAC formation"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-xs text-white placeholder-white/20 focus:outline-hidden focus:border-white/40"
 />
 </div>

 <div className="pt-2">
 <label className="block text-xs font-bold text-white/40 uppercase tracking-wider text-center mb-3">
 How well did you understand it?
 </label>

 <div className="grid grid-cols-1 gap-2">
 <button
 onClick={() => finalizeStudySession('weak', sessionNotes)}
 className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold flex items-center justify-between transition-colors group"
 >
 <div className="flex items-center gap-2">
 <span className="text-base"></span>
 <span>Weak — Need to re-study</span>
 </div>
 <span className="text-[10px] text-rose-400/60 opacity-0 group-hover:opacity-100 transition-opacity">
 Review tomorrow
 </span>
 </button>

 <button
 onClick={() => finalizeStudySession('partial', sessionNotes)}
 className="p-3 rounded-xl border border-amber-500/20 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-semibold flex items-center justify-between transition-colors group"
 >
 <div className="flex items-center gap-2">
 <span className="text-base"></span>
 <span>Partial — Understand some of it</span>
 </div>
 <span className="text-[10px] text-amber-400/60 opacity-0 group-hover:opacity-100 transition-opacity">
 Review in 3 days
 </span>
 </button>

 <button
 onClick={() => finalizeStudySession('good', sessionNotes)}
 className="p-3 rounded-xl border border-yellow-500/20 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 text-xs font-semibold flex items-center justify-between transition-colors group"
 >
 <div className="flex items-center gap-2">
 <span className="text-base"></span>
 <span>Good — Can explain it</span>
 </div>
 <span className="text-[10px] text-yellow-400/60 opacity-0 group-hover:opacity-100 transition-opacity">
 Review in 7 days
 </span>
 </button>

 <button
 onClick={() => finalizeStudySession('confident', sessionNotes)}
 className="p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center justify-between transition-colors group"
 >
 <div className="flex items-center gap-2">
 <span className="text-base"></span>
 <span>Confident — Mastered it</span>
 </div>
 <span className="text-[10px] text-emerald-400/60 opacity-0 group-hover:opacity-100 transition-opacity">
 Review in {state.profile.reviewIntervals?.confident || 14} days
 </span>
 </button>
 </div>
 </div>

 <div className="pt-2 flex justify-between">
 <button
 onClick={() => {
 setSessionNotes('');
 closeCompletionDialog();
 }}
 className="text-xs text-white/30 hover:text-white/60 transition-colors"
 >
 Skip saving
 </button>
 <button
 onClick={() => {
 setSessionNotes('');
 closeCompletionDialog();
 }}
 className="text-xs text-white/30 hover:text-white/60 transition-colors"
 >
 Close
 </button>
 </div>
 </div>
 </div>
 )}

 </div>
 );
};