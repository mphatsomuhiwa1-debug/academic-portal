import React, { useState } from 'react';
import { useAcademic } from '../../context/AcademicContext';
import {
 Plus,
 GraduationCap,
 Trash2,
 Edit2,
 Search,
 MapPin,
 Calendar,
 X,
 FolderPlus,
 Target,
} from 'lucide-react';
import type { Module, Topic, Assessment, MasteryLevel, TimetableSlot } from '../../types';
import { calculateNextReviewDate } from '../../services/spacedRepetition';

// ============================================================
// SYLLABUS VIEW — Manage Everything You Add
// ============================================================

export const SyllabusView: React.FC = () => {
 const {
 state,
 selectedModuleId,
 setSelectedModuleId,
 addModule,
 updateModule,
 deleteModule,
 addTopic,
 updateTopic,
 deleteTopic,
 updateTopicMastery,
 addTimetableSlot,
 updateTimetableSlot,
 deleteTimetableSlot,
 addAssessment,
 updateAssessment,
 deleteAssessment,
 currentDateStr,
 } = useAcademic();

 // ============================================================
 // UI STATE
 // ============================================================

 const [searchQuery, setSearchQuery] = useState('');
 const [activeSection, setActiveSection] = useState<'modules' | 'topics' | 'assessments' | 'timetable'>('modules');

 // Module selection
 const currentModule = selectedModuleId
 ? state.modules.find((m) => m.id === selectedModuleId) || state.modules[0]
 : state.modules[0];

 const moduleTopics = currentModule
 ? state.topics.filter((t) => t.moduleId === currentModule.id)
 : [];

 const moduleAssessments = currentModule
 ? state.assessments.filter((a) => a.moduleId === currentModule.id)
 : [];

 const moduleTimetable = currentModule
 ? state.timetable.filter((s) => s.moduleId === currentModule.id)
 : [];

 // ============================================================
 // FORM STATE
 // ============================================================

 // Module Form
 const [showModuleForm, setShowModuleForm] = useState(false);
 const [editingModule, setEditingModule] = useState<Module | null>(null);
 const [moduleForm, setModuleForm] = useState({
 name: '',
 code: '',
 lecturer: '',
 room: '',
 credits: 20,
 targetGrade: state.profile.targetGrade || 75,
 color: '#ffffff',
 });

 // Topic Form
 const [showTopicForm, setShowTopicForm] = useState(false);
 const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
 const [topicForm, setTopicForm] = useState({
 moduleId: '',
 name: '',
 mastery: 'not_started' as MasteryLevel,
 notes: '',
 keyConcepts: '',
 problem: '',
 });

 // Assessment Form
 const [showAssessmentForm, setShowAssessmentForm] = useState(false);
 const [editingAssessment, setEditingAssessment] = useState<Assessment | null>(null);
 const [assessmentForm, setAssessmentForm] = useState({
 moduleId: '',
 title: '',
 type: 'Test' as Assessment['type'],
 date: currentDateStr,
 weight: 20,
 scoreAchieved: '',
 status: 'upcoming' as Assessment['status'],
 notes: '',
 });

 // Timetable Form
 const [showTimetableForm, setShowTimetableForm] = useState(false);
 const [editingTimetable, setEditingTimetable] = useState<TimetableSlot | null>(null);
 const [timetableForm, setTimetableForm] = useState({
 moduleId: '',
 day: 'Monday' as TimetableSlot['day'],
 startTime: '10:00',
 endTime: '12:00',
 lectureName: '',
 venue: '',
 lecturer: '',
 });

 // ============================================================
 // HANDLERS
 // ============================================================

 // MODULE CRUD
 const handleModuleSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 if (!moduleForm.name.trim() || !moduleForm.code.trim()) return;

 if (editingModule) {
 updateModule({
 ...editingModule,
 ...moduleForm,
 code: moduleForm.code.toUpperCase(),
 });
 } else {
 addModule({
 ...moduleForm,
 code: moduleForm.code.toUpperCase(),
 });
 }
 resetModuleForm();
 };

 const resetModuleForm = () => {
 setShowModuleForm(false);
 setEditingModule(null);
 setModuleForm({
 name: '',
 code: '',
 lecturer: '',
 room: '',
 credits: 20,
 targetGrade: state.profile.targetGrade || 75,
 color: '#ffffff',
 });
 };

 const editModule = (module: Module) => {
 setEditingModule(module);
 setModuleForm({
 name: module.name,
 code: module.code,
 lecturer: module.lecturer || '',
 room: module.room || '',
 credits: module.credits || 20,
 targetGrade: module.targetGrade || state.profile.targetGrade || 75,
 color: module.color || '#ffffff',
 });
 setShowModuleForm(true);
 };

 // TOPIC CRUD
 const handleTopicSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 if (!topicForm.name.trim() || !topicForm.moduleId) return;

 const keyConcepts = topicForm.keyConcepts
 .split(',')
 .map((s) => s.trim())
 .filter(Boolean);

 const nextReview = calculateNextReviewDate(
 topicForm.mastery,
 state.profile,
 new Date(currentDateStr)
 );

 if (editingTopic) {
 updateTopic({
 ...editingTopic,
 ...topicForm,
 keyConcepts,
 nextReview: editingTopic.nextReview,
 });
 } else {
 addTopic({
 moduleId: topicForm.moduleId,
 name: topicForm.name.trim(),
 mastery: topicForm.mastery,
 notes: topicForm.notes.trim() || undefined,
 keyConcepts: keyConcepts.length > 0 ? keyConcepts : undefined,
 problem: topicForm.problem.trim() || undefined,
 nextReview,
 lastStudied: undefined,
 });
 }
 resetTopicForm();
 };

 const resetTopicForm = () => {
 setShowTopicForm(false);
 setEditingTopic(null);
 setTopicForm({
 moduleId: currentModule?.id || '',
 name: '',
 mastery: 'not_started',
 notes: '',
 keyConcepts: '',
 problem: '',
 });
 };

 const editTopic = (topic: Topic) => {
 setEditingTopic(topic);
 setTopicForm({
 moduleId: topic.moduleId,
 name: topic.name,
 mastery: topic.mastery,
 notes: topic.notes || '',
 keyConcepts: (topic.keyConcepts || []).join(', '),
 problem: topic.problem || '',
 });
 setShowTopicForm(true);
 };

 // ASSESSMENT CRUD
 const handleAssessmentSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 if (!assessmentForm.title.trim() || !assessmentForm.moduleId || !assessmentForm.date) return;

 const scoreAchieved = assessmentForm.scoreAchieved.trim()
 ? Number(assessmentForm.scoreAchieved)
 : undefined;

 const status = scoreAchieved !== undefined ? 'graded' : assessmentForm.status;

 if (editingAssessment) {
 updateAssessment({
 ...editingAssessment,
 ...assessmentForm,
 scoreAchieved,
 status,
 });
 } else {
 addAssessment({
 moduleId: assessmentForm.moduleId,
 title: assessmentForm.title.trim(),
 type: assessmentForm.type,
 date: assessmentForm.date,
 weight: assessmentForm.weight,
 scoreAchieved,
 status,
 notes: assessmentForm.notes.trim() || undefined,
 });
 }
 resetAssessmentForm();
 };

 const resetAssessmentForm = () => {
 setShowAssessmentForm(false);
 setEditingAssessment(null);
 setAssessmentForm({
 moduleId: currentModule?.id || '',
 title: '',
 type: 'Test',
 date: currentDateStr,
 weight: 20,
 scoreAchieved: '',
 status: 'upcoming',
 notes: '',
 });
 };

 const editAssessment = (assessment: Assessment) => {
 setEditingAssessment(assessment);
 setAssessmentForm({
 moduleId: assessment.moduleId,
 title: assessment.title,
 type: assessment.type,
 date: assessment.date,
 weight: assessment.weight,
 scoreAchieved: assessment.scoreAchieved !== undefined ? String(assessment.scoreAchieved) : '',
 status: assessment.status,
 notes: assessment.notes || '',
 });
 setShowAssessmentForm(true);
 };

 // TIMETABLE CRUD
 const handleTimetableSubmit = (e: React.FormEvent) => {
 e.preventDefault();
 if (!timetableForm.moduleId || !timetableForm.venue.trim()) return;

 if (editingTimetable) {
 updateTimetableSlot({
 ...editingTimetable,
 ...timetableForm,
 });
 } else {
 addTimetableSlot({
 ...timetableForm,
 lectureName: timetableForm.lectureName.trim() || 'Lecture',
 });
 }
 resetTimetableForm();
 };

 const resetTimetableForm = () => {
 setShowTimetableForm(false);
 setEditingTimetable(null);
 setTimetableForm({
 moduleId: currentModule?.id || '',
 day: 'Monday',
 startTime: '10:00',
 endTime: '12:00',
 lectureName: '',
 venue: '',
 lecturer: '',
 });
 };

 const editTimetable = (slot: TimetableSlot) => {
 setEditingTimetable(slot);
 setTimetableForm({
 moduleId: slot.moduleId,
 day: slot.day,
 startTime: slot.startTime,
 endTime: slot.endTime,
 lectureName: slot.lectureName,
 venue: slot.venue,
 lecturer: slot.lecturer || '',
 });
 setShowTimetableForm(true);
 };

 // ============================================================
 // FILTERING
 // ============================================================

 const filteredModules = state.modules.filter((m) =>
 m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
 m.code.toLowerCase().includes(searchQuery.toLowerCase())
 );

 const filteredTopics = moduleTopics.filter((t) =>
 t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
 (t.keyConcepts || []).some((k) => k.toLowerCase().includes(searchQuery.toLowerCase()))
 );

 // ============================================================
 // RENDER
 // ============================================================

 const PRESET_COLORS = [
 '#ffffff', // White
 '#3B82F6', // Blue
 '#10B981', // Emerald
 '#8B5CF6', // Purple
 '#F59E0B', // Amber
 '#EC4899', // Pink
 '#06B6D4', // Cyan
 '#6366F1', // Indigo
 '#F97316', // Orange
 ];

 return (
 <div className="space-y-6 max-w-7xl mx-auto pb-16">

 {/* ============================================================
 HEADER
 ============================================================ */}
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
 <div>
 <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
 Syllabus Manager
 </h1>
 <p className="text-xs sm:text-sm text-white/30">
 Add and manage your modules, topics, assessments, and timetable
 </p>
 </div>

 <div className="flex items-center gap-2 flex-wrap">
 <button
 data-add-module
 onClick={() => {
 setActiveSection('modules');
 setShowModuleForm(true);
 }}
 className="px-4 py-2 bg-white hover:bg-white/90 text-black text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-xs active:scale-[0.98]"
 >
 <Plus className="w-4 h-4" />
 <span>New Module</span>
 </button>
 </div>
 </div>

 {/* ============================================================
 SECTION NAVIGATION
 ============================================================ */}
 <div className="flex items-center gap-2 overflow-x-auto pb-2">
 {[
 { id: 'modules', label: ' Modules', count: state.modules.length },
 { id: 'topics', label: ' Topics', count: moduleTopics.length },
 { id: 'assessments', label: ' Assessments', count: moduleAssessments.length },
 { id: 'timetable', label: ' Timetable', count: moduleTimetable.length },
 ].map((section) => (
 <button
 key={section.id}
 onClick={() => setActiveSection(section.id as typeof activeSection)}
 className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-2 ${
 activeSection === section.id
 ? 'bg-white text-black shadow-xs'
 : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10 hover:text-white'
 }`}
 >
 <span>{section.label}</span>
 <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
 activeSection === section.id ? 'bg-black/10' : 'bg-white/10 text-white/30'
 }`}>
 {section.count}
 </span>
 </button>
 ))}
 </div>

 {/* ============================================================
 SEARCH
 ============================================================ */}
 <div className="relative">
 <Search className="w-4 h-4 text-white/20 absolute left-3 top-1/2 -translate-y-1/2" />
 <input
 type="text"
 value={searchQuery}
 onChange={(e) => setSearchQuery(e.target.value)}
 placeholder={`Search ${activeSection}...`}
 className="w-full pl-9 pr-4 py-2.5 bg-[#141414] border border-[#1a1a1a] rounded-xl text-sm text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>

 {/* ============================================================
 MODULES SECTION
 ============================================================ */}
 {activeSection === 'modules' && (
 <div className="space-y-4">
 {filteredModules.length === 0 ? (
 <div className="p-12 text-center bg-[#141414] rounded-2xl border border-[#1a1a1a]">
 <FolderPlus className="w-12 h-12 text-white/10 mx-auto mb-3" />
 <h3 className="text-base font-bold text-white">No Modules Yet</h3>
 <p className="text-sm text-white/30">Add your first module to get started</p>
 <button
 data-add-module
 onClick={() => setShowModuleForm(true)}
 className="mt-4 px-4 py-2 bg-white text-black rounded-xl text-sm font-semibold"
 >
 + Add Module
 </button>
 </div>
 ) : (
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
 {filteredModules.map((mod) => {
 const topicCount = state.topics.filter((t) => t.moduleId === mod.id).length;
 const mastered = state.topics.filter(
 (t) => t.moduleId === mod.id && (t.mastery === 'good' || t.mastery === 'confident')
 ).length;
 const pct = topicCount > 0 ? Math.round((mastered / topicCount) * 100) : 0;

 return (
 <div
 key={mod.id}
 className={`p-5 rounded-2xl border transition-all cursor-pointer ${
 selectedModuleId === mod.id
 ? 'bg-white/10 border-white/40 ring-1 ring-white/20'
 : 'bg-[#141414] border-[#1a1a1a] hover:border-white/20'
 }`}
 onClick={() => setSelectedModuleId(mod.id)}
 >
 <div className="flex items-center justify-between mb-3">
 <span
 className="px-2.5 py-1 rounded text-xs font-bold text-black"
 style={{ backgroundColor: mod.color || '#ffffff' }}
 >
 {mod.code}
 </span>
 <div className="flex items-center gap-1">
 <button
 onClick={(e) => {
 e.stopPropagation();
 editModule(mod);
 }}
 className="p-1.5 text-white/30 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
 >
 <Edit2 className="w-3.5 h-3.5" />
 </button>
 <button
 onClick={(e) => {
 e.stopPropagation();
 if (confirm(`Delete "${mod.name}" and all its data?`)) {
 deleteModule(mod.id);
 }
 }}
 className="p-1.5 text-white/30 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
 >
 <Trash2 className="w-3.5 h-3.5" />
 </button>
 </div>
 </div>

 <h3 className="font-bold text-white">{mod.name}</h3>

 <div className="mt-2 space-y-1 text-xs text-white/30">
 {mod.lecturer && (
 <div className="flex items-center gap-1">
 <GraduationCap className="w-3.5 h-3.5" />
 <span>{mod.lecturer}</span>
 </div>
 )}
 {mod.room && (
 <div className="flex items-center gap-1">
 <MapPin className="w-3.5 h-3.5" />
 <span>{mod.room}</span>
 </div>
 )}
 <div className="flex items-center gap-1">
 <Target className="w-3.5 h-3.5" />
 <span>Target: {mod.targetGrade}% · {mod.credits} credits</span>
 </div>
 </div>

 <div className="mt-3 pt-3 border-t border-[#1a1a1a]">
 <div className="flex justify-between text-[10px] text-white/30">
 <span>{topicCount} topics</span>
 <span>{pct}% mastered</span>
 </div>
 <div className="w-full bg-white/5 rounded-full h-1.5 mt-1 overflow-hidden">
 <div
 className="h-full rounded-full transition-all duration-300"
 style={{
 width: `${pct}%`,
 backgroundColor: mod.color || '#ffffff',
 }}
 />
 </div>
 </div>
 </div>
 );
 })}
 </div>
 )}
 </div>
 )}

 {/* ============================================================
 TOPICS SECTION
 ============================================================ */}
 {activeSection === 'topics' && (
 <div className="space-y-4">
 {/* Module selector for topics */}
 {state.modules.length > 0 && (
 <div className="flex items-center gap-2 overflow-x-auto pb-2">
 {state.modules.map((mod) => (
 <button
 key={mod.id}
 onClick={() => setSelectedModuleId(mod.id)}
 className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
 selectedModuleId === mod.id
 ? 'bg-white text-black'
 : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10 hover:text-white'
 }`}
 style={selectedModuleId === mod.id ? {} : { borderColor: mod.color }}
 >
 {mod.code}
 </button>
 ))}
 </div>
 )}

 <div className="flex items-center justify-between">
 <div>
 <h3 className="font-bold text-white">
 {currentModule?.name || 'Select a module'} — Topics
 </h3>
 <p className="text-xs text-white/30">{moduleTopics.length} topics</p>
 </div>
 {currentModule && (
 <button
 data-add-topic
 onClick={() => {
 setTopicForm({ ...topicForm, moduleId: currentModule.id });
 setShowTopicForm(true);
 }}
 className="px-3.5 py-2 bg-white hover:bg-white/90 text-black text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
 >
 <Plus className="w-4 h-4" />
 <span>Add Topic</span>
 </button>
 )}
 </div>

 {filteredTopics.length === 0 ? (
 <div className="p-8 text-center bg-[#141414] rounded-xl border border-[#1a1a1a]">
 <p className="text-sm text-white/30">
 {searchQuery ? 'No topics match your search' : 'No topics added yet'}
 </p>
 </div>
 ) : (
 <div className="space-y-3">
 {filteredTopics.map((topic) => {
 const isReviewDue = topic.nextReview && topic.nextReview <= currentDateStr;

 return (
 <div
 key={topic.id}
 className="p-4 bg-[#141414] rounded-xl border border-[#1a1a1a] hover:border-white/20 transition-all"
 >
 <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
 <div className="flex-1">
 <div className="flex items-center gap-2 flex-wrap">
 <h4 className="font-bold text-sm text-white">
 {topic.name}
 </h4>
 {isReviewDue && (
 <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded-md">
 Review Due
 </span>
 )}
 </div>

 {/* Mastery badge */}
 <div className="flex items-center gap-2 mt-1.5">
 <span className="text-[10px] text-white/30">Mastery:</span>
 <select
 value={topic.mastery}
 onChange={(e) => updateTopicMastery(topic.id, e.target.value as MasteryLevel)}
 className="px-2 py-0.5 bg-black border border-[#1a1a1a] rounded text-xs font-semibold text-white focus:outline-hidden focus:border-white/40"
 >
 <option value="not_started"> Not Started</option>
 <option value="weak"> Weak</option>
 <option value="developing"> Developing</option>
 <option value="good"> Good</option>
 <option value="confident"> Confident</option>
 </select>
 </div>

 {/* Problem field */}
 {topic.problem && (
 <p className="text-xs text-rose-400 mt-1.5 border-l-2 border-rose-400/40 pl-3">
 {topic.problem}
 </p>
 )}

 {topic.keyConcepts && topic.keyConcepts.length > 0 && (
 <div className="flex flex-wrap gap-1 mt-1.5">
 {topic.keyConcepts.map((concept, idx) => (
 <span
 key={idx}
 className="px-2 py-0.5 bg-white/5 text-white/40 rounded text-[10px]"
 >
 {concept}
 </span>
 ))}
 </div>
 )}

 {topic.notes && (
 <p className="text-xs text-white/30 mt-1.5 line-clamp-2">
 {topic.notes}
 </p>
 )}

 <div className="flex items-center gap-3 mt-1.5 text-[10px] text-white/20">
 <span>Last studied: {topic.lastStudied || 'Never'}</span>
 <span>Next review: {topic.nextReview || 'Not set'}</span>
 </div>
 </div>

 <div className="flex items-center gap-1 shrink-0">
 <button
 onClick={() => editTopic(topic)}
 className="p-1.5 text-white/30 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
 >
 <Edit2 className="w-3.5 h-3.5" />
 </button>
 <button
 onClick={() => {
 if (confirm(`Delete topic "${topic.name}"?`)) {
 deleteTopic(topic.id);
 }
 }}
 className="p-1.5 text-white/30 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
 >
 <Trash2 className="w-3.5 h-3.5" />
 </button>
 </div>
 </div>
 </div>
 );
 })}
 </div>
 )}
 </div>
 )}

 {/* ============================================================
 ASSESSMENTS SECTION
 ============================================================ */}
 {activeSection === 'assessments' && (
 <div className="space-y-4">
 {/* Module selector */}
 {state.modules.length > 0 && (
 <div className="flex items-center gap-2 overflow-x-auto pb-2">
 {state.modules.map((mod) => (
 <button
 key={mod.id}
 onClick={() => setSelectedModuleId(mod.id)}
 className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
 selectedModuleId === mod.id
 ? 'bg-white text-black'
 : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10 hover:text-white'
 }`}
 >
 {mod.code}
 </button>
 ))}
 </div>
 )}

 <div className="flex items-center justify-between">
 <div>
 <h3 className="font-bold text-white">
 {currentModule?.name || 'Select a module'} — Assessments
 </h3>
 <p className="text-xs text-white/30">{moduleAssessments.length} assessments</p>
 </div>
 {currentModule && (
 <button
 data-add-assessment
 onClick={() => {
 setAssessmentForm({ ...assessmentForm, moduleId: currentModule.id });
 setShowAssessmentForm(true);
 }}
 className="px-3.5 py-2 bg-white hover:bg-white/90 text-black text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
 >
 <Plus className="w-4 h-4" />
 <span>Add Assessment</span>
 </button>
 )}
 </div>

 {moduleAssessments.length === 0 ? (
 <div className="p-8 text-center bg-[#141414] rounded-xl border border-[#1a1a1a]">
 <p className="text-sm text-white/30">No assessments added yet</p>
 </div>
 ) : (
 <div className="space-y-3">
 {moduleAssessments.map((assessment) => {
 const daysUntil = Math.ceil(
 (new Date(assessment.date).getTime() - new Date(currentDateStr).getTime()) / (1000 * 60 * 60 * 24)
 );
 const isGraded = assessment.status === 'graded';

 return (
 <div
 key={assessment.id}
 className="p-4 bg-[#141414] rounded-xl border border-[#1a1a1a] hover:border-white/20 transition-all"
 >
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
 <div>
 <div className="flex items-center gap-2 flex-wrap">
 <span className="px-2 py-0.5 bg-white/10 text-white/60 text-[10px] font-bold rounded-md">
 {assessment.type}
 </span>
 <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
 isGraded
 ? 'bg-emerald-500/20 text-emerald-400'
 : 'bg-amber-500/20 text-amber-400'
 }`}>
 {isGraded ? ' Graded' : assessment.status === 'submitted' ? ' Submitted' : ' Upcoming'}
 </span>
 </div>
 <h4 className="font-bold text-sm text-white mt-1">
 {assessment.title}
 </h4>
 <div className="flex items-center gap-3 text-xs text-white/30 mt-1">
 <span className="flex items-center gap-1">
 <Calendar className="w-3.5 h-3.5" />
 {assessment.date}
 </span>
 <span>•</span>
 <span>Weight: {assessment.weight}%</span>
 {!isGraded && (
 <>
 <span>•</span>
 <span className={daysUntil <= 7 ? 'text-rose-400 font-bold' : ''}>
 {daysUntil <= 0 ? ' Today!' : `${daysUntil} days`}
 </span>
 </>
 )}
 </div>
 {assessment.notes && (
 <p className="text-xs text-white/30 mt-1">{assessment.notes}</p>
 )}
 </div>

 <div className="flex items-center gap-3">
 {isGraded && assessment.scoreAchieved !== undefined && (
 <div className="text-right">
 <span className="text-lg font-bold text-white">
 {assessment.scoreAchieved}%
 </span>
 <span className="text-[10px] text-white/30 block">
 Score
 </span>
 </div>
 )}
 <div className="flex items-center gap-1">
 <button
 onClick={() => editAssessment(assessment)}
 className="p-1.5 text-white/30 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
 >
 <Edit2 className="w-3.5 h-3.5" />
 </button>
 <button
 onClick={() => {
 if (confirm(`Delete assessment "${assessment.title}"?`)) {
 deleteAssessment(assessment.id);
 }
 }}
 className="p-1.5 text-white/30 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
 >
 <Trash2 className="w-3.5 h-3.5" />
 </button>
 </div>
 </div>
 </div>
 </div>
 );
 })}
 </div>
 )}
 </div>
 )}

 {/* ============================================================
 TIMETABLE SECTION
 ============================================================ */}
 {activeSection === 'timetable' && (
 <div className="space-y-4">
 {/* Module selector */}
 {state.modules.length > 0 && (
 <div className="flex items-center gap-2 overflow-x-auto pb-2">
 {state.modules.map((mod) => (
 <button
 key={mod.id}
 onClick={() => setSelectedModuleId(mod.id)}
 className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
 selectedModuleId === mod.id
 ? 'bg-white text-black'
 : 'bg-white/5 text-white/40 border border-white/5 hover:bg-white/10 hover:text-white'
 }`}
 >
 {mod.code}
 </button>
 ))}
 </div>
 )}

 <div className="flex items-center justify-between">
 <div>
 <h3 className="font-bold text-white">
 {currentModule?.name || 'Select a module'} — Timetable
 </h3>
 <p className="text-xs text-white/30">{moduleTimetable.length} classes</p>
 </div>
 {currentModule && (
 <button
 data-add-class
 onClick={() => {
 setTimetableForm({
 ...timetableForm,
 moduleId: currentModule.id,
 lecturer: currentModule.lecturer || '',
 venue: currentModule.room || '',
 });
 setShowTimetableForm(true);
 }}
 className="px-3.5 py-2 bg-white hover:bg-white/90 text-black text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
 >
 <Plus className="w-4 h-4" />
 <span>Add Class</span>
 </button>
 )}
 </div>

 {moduleTimetable.length === 0 ? (
 <div className="p-8 text-center bg-[#141414] rounded-xl border border-[#1a1a1a]">
 <p className="text-sm text-white/30">No classes scheduled for this module</p>
 </div>
 ) : (
 <div className="space-y-3">
 {moduleTimetable
 .sort((a, b) => {
 const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
 return dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day) || a.startTime.localeCompare(b.startTime);
 })
 .map((slot) => (
 <div
 key={slot.id}
 className="p-4 bg-[#141414] rounded-xl border border-[#1a1a1a] hover:border-white/20 transition-all"
 >
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
 <div>
 <div className="flex items-center gap-3 flex-wrap">
 <span className="font-mono text-sm font-bold text-white/60">
 {slot.startTime} – {slot.endTime}
 </span>
 <span className="px-2 py-0.5 bg-white/10 text-white/40 text-[10px] font-bold rounded-md">
 {slot.day}
 </span>
 </div>
 <h4 className="font-bold text-sm text-white mt-1">
 {slot.lectureName}
 </h4>
 <div className="flex items-center gap-3 text-xs text-white/30 mt-1">
 <span className="flex items-center gap-1">
 <MapPin className="w-3.5 h-3.5" />
 {slot.venue}
 </span>
 {slot.lecturer && (
 <span className="flex items-center gap-1">
 <GraduationCap className="w-3.5 h-3.5" />
 {slot.lecturer}
 </span>
 )}
 </div>
 </div>

 <div className="flex items-center gap-1">
 <button
 onClick={() => editTimetable(slot)}
 className="p-1.5 text-white/30 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
 >
 <Edit2 className="w-3.5 h-3.5" />
 </button>
 <button
 onClick={() => {
 if (confirm(`Delete class "${slot.lectureName}"?`)) {
 deleteTimetableSlot(slot.id);
 }
 }}
 className="p-1.5 text-white/30 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
 >
 <Trash2 className="w-3.5 h-3.5" />
 </button>
 </div>
 </div>
 </div>
 ))}
 </div>
 )}
 </div>
 )}

 {/* ============================================================
 MODULE FORM MODAL
 ============================================================ */}
 {showModuleForm && (
 <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
 <div className="flex items-center justify-between pb-3 border-b border-[#1a1a1a]">
 <h3 className="text-base font-bold text-white">
 {editingModule ? 'Edit Module' : 'Add New Module'}
 </h3>
 <button onClick={resetModuleForm} className="text-white/40 hover:text-white transition-colors">
 <X className="w-5 h-5" />
 </button>
 </div>

 <form onSubmit={handleModuleSubmit} className="space-y-4 text-sm">
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Module Name *
 </label>
 <input
 type="text"
 required
 value={moduleForm.name}
 onChange={(e) => setModuleForm({ ...moduleForm, name: e.target.value })}
 placeholder="e.g. Innate & Adaptive Immunity"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Module Code *
 </label>
 <input
 type="text"
 required
 value={moduleForm.code}
 onChange={(e) => setModuleForm({ ...moduleForm, code: e.target.value })}
 placeholder="e.g. IMMU-301"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 uppercase transition-colors"
 />
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Lecturer
 </label>
 <input
 type="text"
 value={moduleForm.lecturer}
 onChange={(e) => setModuleForm({ ...moduleForm, lecturer: e.target.value })}
 placeholder="e.g. Prof. E. Davies"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Room / Venue
 </label>
 <input
 type="text"
 value={moduleForm.room}
 onChange={(e) => setModuleForm({ ...moduleForm, room: e.target.value })}
 placeholder="e.g. Room B"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Credits
 </label>
 <input
 type="number"
 min={1}
 max={60}
 value={moduleForm.credits}
 onChange={(e) => setModuleForm({ ...moduleForm, credits: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Target Grade (%)
 </label>
 <input
 type="number"
 min={40}
 max={100}
 value={moduleForm.targetGrade}
 onChange={(e) => setModuleForm({ ...moduleForm, targetGrade: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 </div>

 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Color Tag
 </label>
 <div className="flex items-center gap-2 flex-wrap">
 {PRESET_COLORS.map((c) => (
 <button
 key={c}
 type="button"
 onClick={() => setModuleForm({ ...moduleForm, color: c })}
 className={`w-8 h-8 rounded-full transition-transform border-2 ${
 moduleForm.color === c
 ? 'border-white scale-110'
 : 'border-transparent hover:border-white/30'
 }`}
 style={{ backgroundColor: c }}
 />
 ))}
 </div>
 </div>

 <div className="flex justify-end gap-2 pt-3 border-t border-[#1a1a1a]">
 <button
 type="button"
 onClick={resetModuleForm}
 className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/60 rounded-xl font-semibold text-xs transition-colors"
 >
 Cancel
 </button>
 <button
 type="submit"
 className="px-5 py-2 bg-white hover:bg-white/90 text-black rounded-xl font-semibold text-xs shadow-xs transition-colors"
 >
 {editingModule ? 'Save Changes' : 'Add Module'}
 </button>
 </div>
 </form>
 </div>
 </div>
 )}

 {/* ============================================================
 TOPIC FORM MODAL
 ============================================================ */}
 {showTopicForm && (
 <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
 <div className="flex items-center justify-between pb-3 border-b border-[#1a1a1a]">
 <h3 className="text-base font-bold text-white">
 {editingTopic ? 'Edit Topic' : 'Add New Topic'}
 </h3>
 <button onClick={resetTopicForm} className="text-white/40 hover:text-white transition-colors">
 <X className="w-5 h-5" />
 </button>
 </div>

 <form onSubmit={handleTopicSubmit} className="space-y-4 text-sm">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Module *
 </label>
 <select
 value={topicForm.moduleId}
 onChange={(e) => setTopicForm({ ...topicForm, moduleId: e.target.value })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 >
 {state.modules.map((mod) => (
 <option key={mod.id} value={mod.id}>
 [{mod.code}] {mod.name}
 </option>
 ))}
 </select>
 </div>

 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Topic Name *
 </label>
 <input
 type="text"
 required
 value={topicForm.name}
 onChange={(e) => setTopicForm({ ...topicForm, name: e.target.value })}
 placeholder="e.g. B-cell activation"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>

 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Initial Mastery
 </label>
 <select
 value={topicForm.mastery}
 onChange={(e) => setTopicForm({ ...topicForm, mastery: e.target.value as MasteryLevel })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 >
 <option value="not_started"> Not Started</option>
 <option value="weak"> Weak</option>
 <option value="developing"> Developing</option>
 <option value="good"> Good</option>
 <option value="confident"> Confident</option>
 </select>
 </div>

 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Key Concepts (comma separated)
 </label>
 <input
 type="text"
 value={topicForm.keyConcepts}
 onChange={(e) => setTopicForm({ ...topicForm, keyConcepts: e.target.value })}
 placeholder="e.g. BCR, CD40, AID, Germinal Center"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>

 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 What's the Problem? (Your custom field)
 </label>
 <input
 type="text"
 value={topicForm.problem}
 onChange={(e) => setTopicForm({ ...topicForm, problem: e.target.value })}
 placeholder="e.g. Keep confusing C4b2a and C3bBb"
 className="w-full px-3 py-2 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-400 placeholder-rose-400/40 focus:outline-hidden focus:border-rose-400/40 transition-colors"
 />
 <p className="text-[10px] text-white/20 mt-1">
 This shows up on your Today dashboard as "What you said was a problem"
 </p>
 </div>

 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Study Notes / Summary
 </label>
 <textarea
 rows={3}
 value={topicForm.notes}
 onChange={(e) => setTopicForm({ ...topicForm, notes: e.target.value })}
 placeholder="Your study notes, key mechanisms, etc."
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>

 <div className="flex justify-end gap-2 pt-3 border-t border-[#1a1a1a]">
 <button
 type="button"
 onClick={resetTopicForm}
 className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/60 rounded-xl font-semibold text-xs transition-colors"
 >
 Cancel
 </button>
 <button
 type="submit"
 className="px-5 py-2 bg-white hover:bg-white/90 text-black rounded-xl font-semibold text-xs shadow-xs transition-colors"
 >
 {editingTopic ? 'Save Changes' : 'Add Topic'}
 </button>
 </div>
 </form>
 </div>
 </div>
 )}

 {/* ============================================================
 ASSESSMENT FORM MODAL
 ============================================================ */}
 {showAssessmentForm && (
 <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
 <div className="flex items-center justify-between pb-3 border-b border-[#1a1a1a]">
 <h3 className="text-base font-bold text-white">
 {editingAssessment ? 'Edit Assessment' : 'Add Assessment'}
 </h3>
 <button onClick={resetAssessmentForm} className="text-white/40 hover:text-white transition-colors">
 <X className="w-5 h-5" />
 </button>
 </div>

 <form onSubmit={handleAssessmentSubmit} className="space-y-4 text-sm">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Module *
 </label>
 <select
 value={assessmentForm.moduleId}
 onChange={(e) => setAssessmentForm({ ...assessmentForm, moduleId: e.target.value })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 >
 {state.modules.map((mod) => (
 <option key={mod.id} value={mod.id}>
 [{mod.code}] {mod.name}
 </option>
 ))}
 </select>
 </div>

 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Assessment Title *
 </label>
 <input
 type="text"
 required
 value={assessmentForm.title}
 onChange={(e) => setAssessmentForm({ ...assessmentForm, title: e.target.value })}
 placeholder="e.g. Midterm Test: Cellular Immunology"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>

 <div className="grid grid-cols-2 gap-3">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Type
 </label>
 <select
 value={assessmentForm.type}
 onChange={(e) => setAssessmentForm({ ...assessmentForm, type: e.target.value as Assessment['type'] })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 >
 <option value="Test">Test</option>
 <option value="Assignment">Assignment</option>
 <option value="Practical">Practical</option>
 <option value="Presentation">Presentation</option>
 <option value="Midterm">Midterm</option>
 <option value="Final Exam">Final Exam</option>
 <option value="Weekly Exam">Weekly Exam</option>
 </select>
 </div>
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Date *
 </label>
 <input
 type="date"
 required
 value={assessmentForm.date}
 onChange={(e) => setAssessmentForm({ ...assessmentForm, date: e.target.value })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Weight (%)
 </label>
 <input
 type="number"
 min={1}
 max={100}
 value={assessmentForm.weight}
 onChange={(e) => setAssessmentForm({ ...assessmentForm, weight: Number(e.target.value) })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Status
 </label>
 <select
 value={assessmentForm.status}
 onChange={(e) => setAssessmentForm({ ...assessmentForm, status: e.target.value as Assessment['status'] })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 >
 <option value="upcoming">Upcoming</option>
 <option value="submitted">Submitted</option>
 <option value="graded">Graded</option>
 </select>
 </div>
 </div>

 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Score Achieved (%) (leave blank if not graded)
 </label>
 <input
 type="number"
 min={0}
 max={100}
 value={assessmentForm.scoreAchieved}
 onChange={(e) => setAssessmentForm({ ...assessmentForm, scoreAchieved: e.target.value })}
 placeholder="e.g. 72"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>

 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Notes / Feedback
 </label>
 <textarea
 rows={2}
 value={assessmentForm.notes}
 onChange={(e) => setAssessmentForm({ ...assessmentForm, notes: e.target.value })}
 placeholder="e.g. Covers T/B-cell activation, complement"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>

 <div className="flex justify-end gap-2 pt-3 border-t border-[#1a1a1a]">
 <button
 type="button"
 onClick={resetAssessmentForm}
 className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/60 rounded-xl font-semibold text-xs transition-colors"
 >
 Cancel
 </button>
 <button
 type="submit"
 className="px-5 py-2 bg-white hover:bg-white/90 text-black rounded-xl font-semibold text-xs shadow-xs transition-colors"
 >
 {editingAssessment ? 'Save Changes' : 'Add Assessment'}
 </button>
 </div>
 </form>
 </div>
 </div>
 )}

 {/* ============================================================
 TIMETABLE FORM MODAL
 ============================================================ */}
 {showTimetableForm && (
 <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
 <div className="flex items-center justify-between pb-3 border-b border-[#1a1a1a]">
 <h3 className="text-base font-bold text-white">
 {editingTimetable ? 'Edit Class' : 'Add Class to Timetable'}
 </h3>
 <button onClick={resetTimetableForm} className="text-white/40 hover:text-white transition-colors">
 <X className="w-5 h-5" />
 </button>
 </div>

 <form onSubmit={handleTimetableSubmit} className="space-y-4 text-sm">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Module *
 </label>
 <select
 value={timetableForm.moduleId}
 onChange={(e) => setTimetableForm({ ...timetableForm, moduleId: e.target.value })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 >
 {state.modules.map((mod) => (
 <option key={mod.id} value={mod.id}>
 [{mod.code}] {mod.name}
 </option>
 ))}
 </select>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Day
 </label>
 <select
 value={timetableForm.day}
 onChange={(e) => setTimetableForm({ ...timetableForm, day: e.target.value as TimetableSlot['day'] })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 >
 <option value="Monday">Monday</option>
 <option value="Tuesday">Tuesday</option>
 <option value="Wednesday">Wednesday</option>
 <option value="Thursday">Thursday</option>
 <option value="Friday">Friday</option>
 <option value="Saturday">Saturday</option>
 <option value="Sunday">Sunday</option>
 </select>
 </div>
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Lecture Name
 </label>
 <input
 type="text"
 value={timetableForm.lectureName}
 onChange={(e) => setTimetableForm({ ...timetableForm, lectureName: e.target.value })}
 placeholder="e.g. T-Cell Signalling"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Start Time
 </label>
 <input
 type="time"
 value={timetableForm.startTime}
 onChange={(e) => setTimetableForm({ ...timetableForm, startTime: e.target.value })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 End Time
 </label>
 <input
 type="time"
 value={timetableForm.endTime}
 onChange={(e) => setTimetableForm({ ...timetableForm, endTime: e.target.value })}
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Venue / Room *
 </label>
 <input
 type="text"
 required
 value={timetableForm.venue}
 onChange={(e) => setTimetableForm({ ...timetableForm, venue: e.target.value })}
 placeholder="e.g. Room B"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 <div>
 <label className="block text-white/40 font-semibold text-xs mb-1">
 Lecturer
 </label>
 <input
 type="text"
 value={timetableForm.lecturer}
 onChange={(e) => setTimetableForm({ ...timetableForm, lecturer: e.target.value })}
 placeholder="e.g. Prof. E. Davies"
 className="w-full px-3 py-2 bg-black border border-[#1a1a1a] rounded-lg text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 />
 </div>
 </div>

 <div className="flex justify-end gap-2 pt-3 border-t border-[#1a1a1a]">
 <button
 type="button"
 onClick={resetTimetableForm}
 className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white/60 rounded-xl font-semibold text-xs transition-colors"
 >
 Cancel
 </button>
 <button
 type="submit"
 className="px-5 py-2 bg-white hover:bg-white/90 text-black rounded-xl font-semibold text-xs shadow-xs transition-colors"
 >
 {editingTimetable ? 'Save Changes' : 'Add Class'}
 </button>
 </div>
 </form>
 </div>
 </div>
 )}

 </div>
 );
};