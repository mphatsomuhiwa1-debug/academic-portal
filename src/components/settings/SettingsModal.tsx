import React, { useState, useEffect } from 'react';
import { useAcademic } from '../../context/AcademicContext';
import {
 Settings,
 User,
 Calendar,
 Sparkles,
 Download,
 Upload,
 X,
 Save,
 TrendingUp,
 AlertCircle,
 BookOpen,
 Trash2,
 Clock,
} from 'lucide-react';

// ============================================================
// SETTINGS MODAL — Your Control Center
// ============================================================

export const SettingsModal: React.FC = () => {
 const {
 state,
 updateProfile,
 updateSemester,
 currentDateStr,
 } = useAcademic();

 const [isOpen, setIsOpen] = useState(false);
 const [activeTab, setActiveTab] = useState<'profile' | 'semester' | 'weekly' | 'data'>('profile');

 // ============================================================
 // PROFILE FORM STATE
 // ============================================================

 const [profileForm, setProfileForm] = useState({
 name: state.profile.name || '',
 targetGrade: state.profile.targetGrade || 75,
 reminderMinutes: state.profile.reminderMinutes || 15,
 dailyTargetTopics: state.profile.dailyTargetTopics || 2,
 criticalThreshold: state.profile.criticalThreshold || 40,
 midSemesterTarget: state.profile.midSemesterTarget || 75,
 reviewIntervals: state.profile.reviewIntervals || {
 weak: 1,
 developing: 3,
 good: 7,
 confident: 14,
 },
 });

 // Update profile form when state changes
 useEffect(() => {
 setProfileForm({
 name: state.profile.name || '',
 targetGrade: state.profile.targetGrade || 75,
 reminderMinutes: state.profile.reminderMinutes || 15,
 dailyTargetTopics: state.profile.dailyTargetTopics || 2,
 criticalThreshold: state.profile.criticalThreshold || 40,
 midSemesterTarget: state.profile.midSemesterTarget || 75,
 reviewIntervals: state.profile.reviewIntervals || {
 weak: 1,
 developing: 3,
 good: 7,
 confident: 14,
 },
 });
 }, [state.profile]);

 // ============================================================
 // SEMESTER FORM STATE
 // ============================================================

 const [semesterForm, setSemesterForm] = useState({
 name: state.semester.name || '',
 startDate: state.semester.startDate || '',
 endDate: state.semester.endDate || '',
 totalWeeks: state.semester.totalWeeks || 12,
 currentWeek: state.semester.currentWeek || 1,
 });

 // Update semester form when state changes
 useEffect(() => {
 setSemesterForm({
 name: state.semester.name || '',
 startDate: state.semester.startDate || '',
 endDate: state.semester.endDate || '',
 totalWeeks: state.semester.totalWeeks || 12,
 currentWeek: state.semester.currentWeek || 1,
 });
 }, [state.semester]);

 // ============================================================
 // WEEKLY REPORT DATA
 // ============================================================

 const generateWeeklyReport = () => {
 const now = new Date(currentDateStr);
 const weekAgo = new Date(now);
 weekAgo.setDate(weekAgo.getDate() - 7);

 // Sessions in the last 7 days
 const weekSessions = state.studySessions.filter((s) => {
 const sessionDate = new Date(s.date);
 return sessionDate >= weekAgo && sessionDate <= now;
 });

 const totalMinutes = weekSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
 const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

 // Topics studied this week
 const studiedTopicIds = new Set(weekSessions.map((s) => s.topicId));
 const studiedTopics = state.topics.filter((t) => studiedTopicIds.has(t.id));

 // Mastery changes (topics that improved to good/confident)
 const masteryImprovements = studiedTopics.filter((t) => {
 return t.mastery === 'good' || t.mastery === 'confident';
 }).length;

 // Assessments in the next 7 days
 const nextWeek = new Date(now);
 nextWeek.setDate(nextWeek.getDate() + 7);
 const upcomingAssessments = state.assessments.filter((a) => {
 const assDate = new Date(a.date);
 return assDate >= now && assDate <= nextWeek && a.status !== 'graded';
 });

 // Topics due for review
 const dueTopics = state.topics.filter((t) => {
 return t.nextReview && t.nextReview <= currentDateStr;
 });

 // Calculate weekly trend (compare to previous week)
 const twoWeeksAgo = new Date(now);
 twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
 const prevWeekSessions = state.studySessions.filter((s) => {
 const sessionDate = new Date(s.date);
 return sessionDate >= twoWeeksAgo && sessionDate < weekAgo;
 });
 const prevWeekMinutes = prevWeekSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
 const trend = prevWeekMinutes > 0 ? Math.round(((totalMinutes - prevWeekMinutes) / prevWeekMinutes) * 100) : 0;

 return {
 weekSessions,
 totalMinutes,
 totalHours,
 studiedTopics,
 masteryImprovements,
 upcomingAssessments,
 dueTopics,
 totalSessions: weekSessions.length,
 uniqueTopics: studiedTopicIds.size,
 trend,
 prevWeekMinutes,
 };
 };

 const report = generateWeeklyReport();

 // ============================================================
 // HANDLERS
 // ============================================================

 const handleProfileSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 await updateProfile(profileForm);
 alert(' Profile updated successfully!');
 };

 const handleSemesterSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 await updateSemester(semesterForm);
 alert(' Semester updated successfully!');
 };

 const handleExportData = () => {
 const dataStr = JSON.stringify(state, null, 2);
 const blob = new Blob([dataStr], { type: 'application/json' });
 const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = `study_hub_backup_${new Date().toISOString().split('T')[0]}.json`;
 a.click();
 URL.revokeObjectURL(url);
 };

 const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0];
 if (!file) return;

 const reader = new FileReader();
 reader.onload = (event) => {
 try {
 const data = JSON.parse(event.target?.result as string);
 if (data.modules && data.topics) {
 localStorage.setItem('immunology_study_hub_v1', JSON.stringify(data));
 alert(' Data imported successfully! Please refresh the page.');
 window.location.reload();
 } else {
 alert(' Invalid data format.');
 }
 } catch (err) {
 alert(' Could not parse JSON file.');
 }
 };
 reader.readAsText(file);
 };

 const handleResetData = () => {
 if (confirm(' Are you sure? This will delete ALL your data!')) {
 if (confirm(' REALLY sure? This cannot be undone!')) {
 localStorage.removeItem('immunology_study_hub_v1');
 alert(' Data reset. Refreshing page...');
 window.location.reload();
 }
 }
 };

 // ============================================================
 // RENDER
 // ============================================================

 return (
 <>
 {/* Trigger Button */}
 <button
 onClick={() => setIsOpen(true)}
 className="p-2 text-white/40 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
 title="Settings"
 >
 <Settings className="w-4 h-4" />
 </button>

 {/* Modal */}
 {isOpen && (
 <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl max-w-3xl w-full max-h-[90vh] shadow-2xl flex flex-col">

 {/* Header */}
 <div className="flex items-center justify-between p-6 pb-3 border-b border-[#1a1a1a]">
 <div className="flex items-center gap-2">
 <Settings className="w-5 h-5 text-white/60" />
 <h3 className="text-base font-bold text-white">
 Settings & Control Center
 </h3>
 </div>
 <button
 onClick={() => setIsOpen(false)}
 className="text-white/40 hover:text-white transition-colors"
 >
 <X className="w-5 h-5" />
 </button>
 </div>

 {/* Tabs */}
 <div className="flex items-center gap-1 px-6 pt-4 border-b border-[#1a1a1a] overflow-x-auto">
 {[
 { id: 'profile', label: ' Profile', icon: User },
 { id: 'semester', label: ' Semester', icon: Calendar },
 { id: 'weekly', label: ' Weekly Report', icon: TrendingUp },
 { id: 'data', label: ' Data', icon: Download },
 ].map((tab) => {
 const Icon = tab.icon;
 const isActive = activeTab === tab.id;
 return (
 <button
 key={tab.id}
 onClick={() => setActiveTab(tab.id as typeof activeTab)}
 className={`px-4 py-2 text-xs font-semibold rounded-t-lg transition-all flex items-center gap-1.5 ${
 isActive
 ? 'bg-white/5 text-white border-b-2 border-white'
 : 'text-white/40 hover:text-white/60'
 }`}
 >
 <Icon className="w-3.5 h-3.5" />
 <span className="hidden sm:inline">{tab.label}</span>
 </button>
 );
 })}
 </div>

 {/* Content */}
 <div className="flex-1 overflow-y-auto p-6 space-y-6">

 {/* ============================================================
 PROFILE TAB
 ============================================================ */}
 {activeTab === 'profile' && (
 <form onSubmit={handleProfileSubmit} className="space-y-4">
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Your Name *
 </label>
 <input
 type="text"
 required
 value={profileForm.name}
 onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
 placeholder="e.g. Mphatso"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Degree Target (%)
 </label>
 <input
 type="number"
 min={40}
 max={100}
 value={profileForm.targetGrade}
 onChange={(e) => setProfileForm({ ...profileForm, targetGrade: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 <p className="text-[10px] text-white/20 mt-1">Your overall degree target (e.g., 75%)</p>
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Class Reminder (minutes before)
 </label>
 <select
 value={profileForm.reminderMinutes}
 onChange={(e) => setProfileForm({ ...profileForm, reminderMinutes: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white focus:outline-hidden focus:border-white/40 transition-colors"
 >
 <option value={5}>5 minutes</option>
 <option value={10}>10 minutes</option>
 <option value={15}>15 minutes</option>
 <option value={30}>30 minutes</option>
 <option value={60}>60 minutes</option>
 </select>
 </div>
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Daily Topic Target
 </label>
 <select
 value={profileForm.dailyTargetTopics}
 onChange={(e) => setProfileForm({ ...profileForm, dailyTargetTopics: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white focus:outline-hidden focus:border-white/40 transition-colors"
 >
 <option value={1}>1 topic/day</option>
 <option value={2}>2 topics/day</option>
 <option value={3}>3 topics/day</option>
 <option value={4}>4 topics/day</option>
 <option value={5}>5 topics/day</option>
 </select>
 </div>
 </div>

 {/* Critical Threshold & Mid-Semester Target */}
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Critical Threshold (%)
 </label>
 <input
 type="number"
 min={0}
 max={100}
 value={profileForm.criticalThreshold}
 onChange={(e) => setProfileForm({ ...profileForm, criticalThreshold: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 <p className="text-[10px] text-white/20 mt-1">e.g., 40% = 16/40 — the failure line</p>
 </div>
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Mid-Semester Target (%)
 </label>
 <input
 type="number"
 min={0}
 max={100}
 value={profileForm.midSemesterTarget}
 onChange={(e) => setProfileForm({ ...profileForm, midSemesterTarget: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 <p className="text-[10px] text-white/20 mt-1">e.g., 75% = 30/40</p>
 </div>
 </div>

 {/* Review Intervals */}
 <div className="p-4 bg-black/50 rounded-xl border border-[#1a1a1a]">
 <div className="flex items-center gap-2 mb-3">
 <Clock className="w-4 h-4 text-white/40" />
 <span className="text-xs font-semibold text-white/60">Spaced Repetition Intervals (days)</span>
 </div>
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
 <div>
 <label className="block text-white/30 text-[10px] font-semibold mb-1">Weak</label>
 <input
 type="number"
 min={1}
 max={30}
 value={profileForm.reviewIntervals?.weak || 1}
 onChange={(e) => setProfileForm({
 ...profileForm,
 reviewIntervals: {
 ...profileForm.reviewIntervals,
 weak: Number(e.target.value)
 }
 })}
 className="w-full px-2 py-1.5 bg-black border border-[#1a1a1a] rounded-lg text-white text-xs focus:outline-hidden focus:border-white/40"
 />
 </div>
 <div>
 <label className="block text-white/30 text-[10px] font-semibold mb-1">Developing</label>
 <input
 type="number"
 min={1}
 max={30}
 value={profileForm.reviewIntervals?.developing || 3}
 onChange={(e) => setProfileForm({
 ...profileForm,
 reviewIntervals: {
 ...profileForm.reviewIntervals,
 developing: Number(e.target.value)
 }
 })}
 className="w-full px-2 py-1.5 bg-black border border-[#1a1a1a] rounded-lg text-white text-xs focus:outline-hidden focus:border-white/40"
 />
 </div>
 <div>
 <label className="block text-white/30 text-[10px] font-semibold mb-1">Good</label>
 <input
 type="number"
 min={1}
 max={30}
 value={profileForm.reviewIntervals?.good || 7}
 onChange={(e) => setProfileForm({
 ...profileForm,
 reviewIntervals: {
 ...profileForm.reviewIntervals,
 good: Number(e.target.value)
 }
 })}
 className="w-full px-2 py-1.5 bg-black border border-[#1a1a1a] rounded-lg text-white text-xs focus:outline-hidden focus:border-white/40"
 />
 </div>
 <div>
 <label className="block text-white/30 text-[10px] font-semibold mb-1">Confident</label>
 <input
 type="number"
 min={1}
 max={30}
 value={profileForm.reviewIntervals?.confident || 14}
 onChange={(e) => setProfileForm({
 ...profileForm,
 reviewIntervals: {
 ...profileForm.reviewIntervals,
 confident: Number(e.target.value)
 }
 })}
 className="w-full px-2 py-1.5 bg-black border border-[#1a1a1a] rounded-lg text-white text-xs focus:outline-hidden focus:border-white/40"
 />
 </div>
 </div>
 <p className="text-[10px] text-white/20 mt-2">How many days until you review a topic at each mastery level</p>
 </div>

 <div className="pt-3 border-t border-[#1a1a1a] flex justify-end">
 <button
 type="submit"
 className="px-5 py-2 bg-white hover:bg-white/90 text-black rounded-xl font-semibold text-xs shadow-xs flex items-center gap-2 transition-colors"
 >
 <Save className="w-3.5 h-3.5" />
 <span>Save Profile</span>
 </button>
 </div>
 </form>
 )}

 {/* ============================================================
 SEMESTER TAB
 ============================================================ */}
 {activeTab === 'semester' && (
 <form onSubmit={handleSemesterSubmit} className="space-y-4">
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Semester Name *
 </label>
 <input
 type="text"
 required
 value={semesterForm.name}
 onChange={(e) => setSemesterForm({ ...semesterForm, name: e.target.value })}
 placeholder="e.g. Year 3 Semester 1"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Start Date *
 </label>
 <input
 type="date"
 required
 value={semesterForm.startDate}
 onChange={(e) => setSemesterForm({ ...semesterForm, startDate: e.target.value })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 End Date *
 </label>
 <input
 type="date"
 required
 value={semesterForm.endDate}
 onChange={(e) => setSemesterForm({ ...semesterForm, endDate: e.target.value })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Total Weeks
 </label>
 <input
 type="number"
 min={1}
 max={30}
 value={semesterForm.totalWeeks}
 onChange={(e) => setSemesterForm({ ...semesterForm, totalWeeks: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 <div>
 <label className="block text-white/40 text-xs font-semibold mb-1.5">
 Current Week
 </label>
 <div className="flex items-center gap-2">
 <input
 type="number"
 min={1}
 max={semesterForm.totalWeeks || 12}
 value={semesterForm.currentWeek}
 onChange={(e) => setSemesterForm({ ...semesterForm, currentWeek: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-xl text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 <span className="text-xs text-white/30 whitespace-nowrap">
 of {semesterForm.totalWeeks || 12}
 </span>
 </div>
 </div>
 </div>

 <div className="pt-3 border-t border-[#1a1a1a] flex justify-end gap-2">
 <button
 type="button"
 onClick={() => {
 const prev = Math.max(1, semesterForm.currentWeek - 1);
 setSemesterForm({ ...semesterForm, currentWeek: prev });
 }}
 className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/60 rounded-lg text-xs font-semibold transition-colors"
 >
 ← Previous Week
 </button>
 <button
 type="button"
 onClick={() => {
 const next = Math.min(semesterForm.totalWeeks || 12, semesterForm.currentWeek + 1);
 setSemesterForm({ ...semesterForm, currentWeek: next });
 }}
 className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/60 rounded-lg text-xs font-semibold transition-colors"
 >
 Next Week →
 </button>
 <button
 type="submit"
 className="px-5 py-2 bg-white hover:bg-white/90 text-black rounded-xl font-semibold text-xs shadow-xs flex items-center gap-2 transition-colors"
 >
 <Save className="w-3.5 h-3.5" />
 <span>Save Semester</span>
 </button>
 </div>

 {/* Semester Progress Preview */}
 {semesterForm.startDate && semesterForm.endDate && semesterForm.totalWeeks > 0 && (
 <div className="p-4 bg-black/50 rounded-xl border border-[#1a1a1a]">
 <div className="flex items-center justify-between text-xs mb-2">
 <span className="text-white/30">Semester Progress</span>
 <span className="font-semibold text-white/60">
 Week {semesterForm.currentWeek} of {semesterForm.totalWeeks}
 </span>
 </div>
 <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
 <div
 className="bg-white/40 h-full rounded-full transition-all duration-300"
 style={{
 width: `${((semesterForm.currentWeek || 1) / (semesterForm.totalWeeks || 12)) * 100}%`,
 }}
 />
 </div>
 <div className="flex justify-between text-[10px] text-white/20 mt-1.5">
 <span>{semesterForm.startDate}</span>
 <span>{semesterForm.endDate}</span>
 </div>
 </div>
 )}
 </form>
 )}

 {/* ============================================================
 WEEKLY REPORT TAB
 ============================================================ */}
 {activeTab === 'weekly' && (
 <div className="space-y-6">
 {/* Header */}
 <div className="flex items-center justify-between">
 <div>
 <h4 className="text-base font-bold text-white">
 Weekly Report
 </h4>
 <p className="text-xs text-white/30">
 Week of {new Date(currentDateStr).toLocaleDateString('en-GB', {
 day: 'numeric',
 month: 'long',
 year: 'numeric'
 })}
 </p>
 </div>
 <div className="flex items-center gap-2">
 {report.trend > 0 && (
 <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
 ↑ {report.trend}% vs last week
 </span>
 )}
 {report.trend < 0 && (
 <span className="text-xs text-rose-400 font-semibold flex items-center gap-1">
 ↓ {Math.abs(report.trend)}% vs last week
 </span>
 )}
 <span className="text-xs text-white/30">
 {report.totalSessions} sessions
 </span>
 </div>
 </div>

 {/* Stats Grid */}
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
 <div className="p-3 bg-white/5 rounded-xl text-center">
 <span className="block text-xl font-bold text-white/60">
 {report.totalHours}h
 </span>
 <span className="text-[10px] text-white/30">Total Study Time</span>
 </div>
 <div className="p-3 bg-white/5 rounded-xl text-center">
 <span className="block text-xl font-bold text-emerald-400">
 {report.totalSessions}
 </span>
 <span className="text-[10px] text-white/30">Sessions</span>
 </div>
 <div className="p-3 bg-white/5 rounded-xl text-center">
 <span className="block text-xl font-bold text-amber-400">
 {report.uniqueTopics}
 </span>
 <span className="text-[10px] text-white/30">Topics Studied</span>
 </div>
 <div className="p-3 bg-white/5 rounded-xl text-center">
 <span className="block text-xl font-bold text-rose-400">
 {report.dueTopics.length}
 </span>
 <span className="text-[10px] text-white/30">Reviews Due</span>
 </div>
 </div>

 {/* Mastery Improvements */}
 {report.masteryImprovements > 0 && (
 <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 flex items-center gap-3">
 <Sparkles className="w-5 h-5 text-emerald-400" />
 <div>
 <p className="text-sm font-semibold text-emerald-400">
 {report.masteryImprovements} topics mastered!
 </p>
 <p className="text-xs text-emerald-400/60">
 You're making great progress this week
 </p>
 </div>
 </div>
 )}

 {/* Upcoming Assessments */}
 {report.upcomingAssessments.length > 0 && (
 <div>
 <h5 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2">
 Upcoming Assessments ({report.upcomingAssessments.length})
 </h5>
 <div className="space-y-2">
 {report.upcomingAssessments.map((ass) => {
 const mod = state.modules.find((m) => m.id === ass.moduleId);
 const daysUntil = Math.ceil(
 (new Date(ass.date).getTime() - new Date(currentDateStr).getTime()) / (1000 * 60 * 60 * 24)
 );
 return (
 <div
 key={ass.id}
 className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 flex items-center justify-between"
 >
 <div>
 <span
 className="px-1.5 py-0.2 rounded text-[10px] font-bold text-black"
 style={{ backgroundColor: mod?.color || '#ffffff' }}
 >
 {mod?.code}
 </span>
 <span className="text-xs font-semibold text-white ml-1.5">
 {ass.title}
 </span>
 </div>
 <span className={`text-xs font-bold ${daysUntil <= 3 ? 'text-rose-400' : 'text-amber-400'}`}>
 {daysUntil} days
 </span>
 </div>
 );
 })}
 </div>
 </div>
 )}

 {/* Topics Studied This Week */}
 {report.studiedTopics.length > 0 && (
 <div>
 <h5 className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2">
 Topics Studied ({report.studiedTopics.length})
 </h5>
 <div className="flex flex-wrap gap-1.5">
 {report.studiedTopics.map((topic) => {
 const mod = state.modules.find((m) => m.id === topic.moduleId);
 return (
 <span
 key={topic.id}
 className="px-2.5 py-1 bg-white/5 text-white/60 rounded-lg text-xs font-medium flex items-center gap-1.5"
 >
 <span
 className="w-2 h-2 rounded-full"
 style={{ backgroundColor: mod?.color || '#ffffff' }}
 />
 {topic.name}
 </span>
 );
 })}
 </div>
 </div>
 )}

 {/* No data state */}
 {report.totalSessions === 0 && (
 <div className="p-8 text-center bg-white/5 rounded-xl">
 <BookOpen className="w-10 h-10 text-white/20 mx-auto mb-2" />
 <p className="text-sm text-white/30">No study sessions this week</p>
 <p className="text-xs text-white/20">Start your first session in the Study tab!</p>
 </div>
 )}
 </div>
 )}

 {/* ============================================================
 DATA TAB
 ============================================================ */}
 {activeTab === 'data' && (
 <div className="space-y-6">
 <div>
 <h4 className="text-base font-bold text-white mb-1">
 Data Management
 </h4>
 <p className="text-xs text-white/30">
 Export, import, or reset all your data
 </p>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div className="p-4 bg-white/5 rounded-xl border border-[#1a1a1a]">
 <div className="flex items-center gap-2 mb-2">
 <Download className="w-4 h-4 text-white/40" />
 <h5 className="font-bold text-sm text-white">Export Data</h5>
 </div>
 <p className="text-xs text-white/30 mb-3">
 Download a JSON backup of all your data
 </p>
 <button
 onClick={handleExportData}
 className="px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
 >
 <Download className="w-3.5 h-3.5" />
 <span>Download Backup</span>
 </button>
 </div>

 <div className="p-4 bg-white/5 rounded-xl border border-[#1a1a1a]">
 <div className="flex items-center gap-2 mb-2">
 <Upload className="w-4 h-4 text-white/40" />
 <h5 className="font-bold text-sm text-white">Import Data</h5>
 </div>
 <p className="text-xs text-white/30 mb-3">
 Restore from a JSON backup file
 </p>
 <label className="px-4 py-2 bg-white hover:bg-white/90 text-black rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-colors">
 <Upload className="w-3.5 h-3.5" />
 <span>Choose File</span>
 <input
 type="file"
 accept=".json"
 onChange={handleImportData}
 className="hidden"
 />
 </label>
 </div>
 </div>

 {/* Reset Section */}
 <div className="p-4 bg-rose-500/10 rounded-xl border border-rose-500/20">
 <div className="flex items-center gap-2 mb-2">
 <AlertCircle className="w-4 h-4 text-rose-400" />
 <h5 className="font-bold text-sm text-rose-400">Danger Zone</h5>
 </div>
 <p className="text-xs text-rose-400/60 mb-3">
 This will permanently delete ALL your data. This cannot be undone!
 </p>
 <button
 onClick={handleResetData}
 className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
 >
 <Trash2 className="w-3.5 h-3.5" />
 <span>Reset All Data</span>
 </button>
 </div>

 {/* Data Stats */}
 <div className="p-4 bg-white/5 rounded-xl border border-[#1a1a1a]">
 <h5 className="font-bold text-xs text-white/40 uppercase tracking-wider mb-2">
 Data Summary
 </h5>
 <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
 <div>
 <span className="text-white/30">Modules:</span>
 <span className="font-semibold text-white ml-1">
 {state.modules.length}
 </span>
 </div>
 <div>
 <span className="text-white/30">Topics:</span>
 <span className="font-semibold text-white ml-1">
 {state.topics.length}
 </span>
 </div>
 <div>
 <span className="text-white/30">Assessments:</span>
 <span className="font-semibold text-white ml-1">
 {state.assessments.length}
 </span>
 </div>
 <div>
 <span className="text-white/30">Classes:</span>
 <span className="font-semibold text-white ml-1">
 {state.timetable.length}
 </span>
 </div>
 <div>
 <span className="text-white/30">Study Sessions:</span>
 <span className="font-semibold text-white ml-1">
 {state.studySessions.length}
 </span>
 </div>
 <div>
 <span className="text-white/30">Storage Used:</span>
 <span className="font-semibold text-white ml-1">
 {Math.round(JSON.stringify(state).length / 1024)} KB
 </span>
 </div>
 </div>
 </div>
 </div>
 )}

 </div>
 </div>
 </div>
 )}
 </>
 );
};