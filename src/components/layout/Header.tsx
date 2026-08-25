import React, { useState } from 'react';
import { useAcademic } from '../../context/AcademicContext';
import { SettingsModal } from '../settings/SettingsModal';
import {
 Plus,
 Clock,
 Play,
 Pause,
 Square,
 ChevronDown,
 BookOpen,
 FolderPlus,
 Calendar,
 GraduationCap,
 Sparkles,
} from 'lucide-react';

export const Header: React.FC = () => {
 const {
 state,
 activeTimer,
 pauseTimer,
 resumeTimer,
 stopTimer,
 setActiveTab,
 } = useAcademic();

 const [addMenuOpen, setAddMenuOpen] = useState(false);

 const formatTimer = (totalSecs: number) => {
 const mins = Math.floor(totalSecs / 60);
 const secs = totalSecs % 60;
 return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
 };

 const timerTopic = activeTimer
 ? state.topics.find((t) => t.id === activeTimer.topicId)
 : null;

 const today = new Date();
 const formattedDate = today.toLocaleDateString('en-GB', {
 weekday: 'long',
 day: 'numeric',
 month: 'long',
 year: 'numeric',
 });

 const semesterInfo = state.semester.name
 ? `${state.semester.name} · Week ${state.semester.currentWeek} of ${state.semester.totalWeeks}`
 : 'No semester set';

 return (
 <header className="sticky top-0 z-30 bg-black border-b border-[#1a1a1a]">
 <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
 {/* Left: Brand + Date */}
 <div className="flex items-center gap-3">
 <div className="flex items-center gap-2.5">
 {/* Logo — Replace this div with your image */}
 <div className="w-9 h-9 rounded-xl bg-white text-black flex items-center justify-center overflow-hidden">
 <img
 src="/src/assets/studyhub.png"
 alt="Study Hub Logo"
 className="w-7 h-7 object-contain"
 />
 </div>
 <div>
 <div className="flex items-center gap-2">
 <span className="font-bold text-white tracking-tight text-base">
 Study Hub
 </span>
 {state.semester.name && (
 <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 bg-white/10 text-white/60 rounded-md border border-white/10">
 {state.semester.name}
 </span>
 )}
 </div>
 <p className="text-xs text-white/40 hidden sm:block">
 {formattedDate} · {semesterInfo}
 </p>
 </div>
 </div>
 </div>

 {/* Center: Active Timer */}
 <div className="flex items-center gap-3">
 {activeTimer ? (
 <div className="flex items-center gap-2 px-3.5 py-1.5 bg-white/5 border border-white/10 rounded-full text-white shadow-xs">
 <Clock className="w-4 h-4 text-white/60 animate-spin" />
 <span className="text-xs font-semibold max-w-[140px] truncate hidden md:inline text-white/80">
 {timerTopic?.name || 'Studying'}
 </span>
 <span className="font-mono text-sm font-bold text-white">
 {formatTimer(activeTimer.remainingSeconds)}
 </span>
 <div className="flex items-center gap-1 ml-1 border-l border-white/10 pl-2">
 {activeTimer.isRunning ? (
 <button
 onClick={pauseTimer}
 className="p-1 hover:bg-white/10 rounded-full transition-colors text-white/60 hover:text-white"
 >
 <Pause className="w-3.5 h-3.5" />
 </button>
 ) : (
 <button
 onClick={resumeTimer}
 className="p-1 hover:bg-white/10 rounded-full transition-colors text-white/60 hover:text-white"
 >
 <Play className="w-3.5 h-3.5" />
 </button>
 )}
 <button
 onClick={() => stopTimer(true)}
 className="p-1 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white/80"
 >
 <Square className="w-3.5 h-3.5" />
 </button>
 </div>
 </div>
 ) : (
 <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/5 text-xs text-white/40">
 <span> {state.topics.length} topics</span>
 {state.topics.filter(t => t.mastery === 'weak' || t.mastery === 'not_started').length > 0 && (
 <span className="text-white/60 font-semibold">
 · {state.topics.filter(t => t.mastery === 'weak' || t.mastery === 'not_started').length} weak
 </span>
 )}
 </div>
 )}
 </div>

 {/* Right: Actions */}
 <div className="flex items-center gap-2">
 {/* Quick Add Dropdown */}
 <div className="relative">
 <button
 onClick={() => setAddMenuOpen(!addMenuOpen)}
 className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-white/90 active:scale-[0.98] text-black rounded-lg text-xs font-semibold transition-all shadow-xs"
 >
 <Plus className="w-4 h-4" />
 <span className="hidden sm:inline">Add</span>
 <ChevronDown className="w-3.5 h-3.5 opacity-60" />
 </button>

 {addMenuOpen && (
 <>
 <div className="fixed inset-0 z-40" onClick={() => setAddMenuOpen(false)} />
 <div className="absolute right-0 mt-2 w-48 bg-[#141414] border border-[#1a1a1a] rounded-xl shadow-2xl py-1.5 z-50 text-xs">
 <button
 onClick={() => {
 setActiveTab('syllabus');
 setAddMenuOpen(false);
 setTimeout(() => {
 const addBtn = document.querySelector('[data-add-module]');
 if (addBtn) (addBtn as HTMLButtonElement).click();
 }, 100);
 }}
 className="w-full text-left px-3 py-2 text-white/80 hover:bg-white/5 flex items-center gap-2.5"
 >
 <FolderPlus className="w-4 h-4 text-white/40" />
 <span>New Module</span>
 </button>
 <button
 onClick={() => {
 setActiveTab('syllabus');
 setAddMenuOpen(false);
 setTimeout(() => {
 const addBtn = document.querySelector('[data-add-topic]');
 if (addBtn) (addBtn as HTMLButtonElement).click();
 }, 100);
 }}
 className="w-full text-left px-3 py-2 text-white/80 hover:bg-white/5 flex items-center gap-2.5"
 >
 <BookOpen className="w-4 h-4 text-white/40" />
 <span>New Topic</span>
 </button>
 <button
 onClick={() => {
 setActiveTab('syllabus');
 setAddMenuOpen(false);
 setTimeout(() => {
 const addBtn = document.querySelector('[data-add-class]');
 if (addBtn) (addBtn as HTMLButtonElement).click();
 }, 100);
 }}
 className="w-full text-left px-3 py-2 text-white/80 hover:bg-white/5 flex items-center gap-2.5"
 >
 <Calendar className="w-4 h-4 text-white/40" />
 <span>Schedule Class</span>
 </button>
 <button
 onClick={() => {
 setActiveTab('syllabus');
 setAddMenuOpen(false);
 setTimeout(() => {
 const addBtn = document.querySelector('[data-add-assessment]');
 if (addBtn) (addBtn as HTMLButtonElement).click();
 }, 100);
 }}
 className="w-full text-left px-3 py-2 text-white/80 hover:bg-white/5 flex items-center gap-2.5"
 >
 <GraduationCap className="w-4 h-4 text-white/40" />
 <span>Add Assessment</span>
 </button>
 <div className="border-t border-white/5 my-1" />
 <button
 onClick={() => {
 setActiveTab('study');
 setAddMenuOpen(false);
 }}
 className="w-full text-left px-3 py-2 text-white font-semibold hover:bg-white/5 flex items-center gap-2.5"
 >
 <Sparkles className="w-4 h-4" />
 <span>Start Study Session</span>
 </button>
 </div>
 </>
 )}
 </div>

 {/* Settings Modal */}
 <SettingsModal />

 {/* Avatar */}
 <div className="flex items-center gap-2 pl-1 border-l border-white/5">
 <div
 className="w-8 h-8 rounded-full bg-white text-black font-bold flex items-center justify-center text-xs"
 title={state.profile.name || 'Set your name'}
 >
 {state.profile.name ? state.profile.name.charAt(0).toUpperCase() : '?'}
 </div>
 </div>
 </div>
 </div>
 </header>
 );
};