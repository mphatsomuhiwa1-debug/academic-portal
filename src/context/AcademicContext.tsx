import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type{
 AcademicState,
 Module,
 Topic,
 TimetableSlot,
 Assessment,
 StudySession,
 UserProfile,
 MasteryLevel,
 UnderstandingRating,
 SemesterConfig,
} from '../types';
import { calculateNextReviewDate } from '../services/spacedRepetition';

// ============================================================
// TYPES
// ============================================================

export type TabType = 'today' | 'syllabus' | 'study';

interface AcademicContextType {
 // State
 state: AcademicState;
 activeTab: TabType;
 currentDateStr: string;
 isLoading: boolean;
 error: string | null;

 // Navigation
 setActiveTab: (tab: TabType) => void;

 // Tab-specific selection
 selectedModuleId: string | null;
 setSelectedModuleId: (id: string | null) => void;

 // Auth
 signIn: (email: string, password: string) => Promise<void>;
 signUp: (email: string, password: string) => Promise<void>;
 signOut: () => Promise<void>;
 user: any;

 // CRUD: Modules
 addModule: (module: Omit<Module, 'id'>) => Promise<void>;
 updateModule: (module: Module) => Promise<void>;
 deleteModule: (id: string) => Promise<void>;

 // CRUD: Topics
 addTopic: (topic: Omit<Topic, 'id'>) => Promise<void>;
 updateTopic: (topic: Topic) => Promise<void>;
 deleteTopic: (id: string) => Promise<void>;
 updateTopicMastery: (topicId: string, mastery: MasteryLevel) => Promise<void>;
 updateTopicProblem: (topicId: string, problem: string) => Promise<void>;

 // CRUD: Timetable
 addTimetableSlot: (slot: Omit<TimetableSlot, 'id'>) => Promise<void>;
 updateTimetableSlot: (slot: TimetableSlot) => Promise<void>;
 deleteTimetableSlot: (id: string) => Promise<void>;

 // CRUD: Assessments
 addAssessment: (assessment: Omit<Assessment, 'id'>) => Promise<void>;
 updateAssessment: (assessment: Assessment) => Promise<void>;
 deleteAssessment: (id: string) => Promise<void>;

 // CRUD: Study Sessions
 addStudySession: (session: Omit<StudySession, 'id'>) => Promise<void>;

 // CRUD: Semester
 updateSemester: (semester: SemesterConfig) => Promise<void>;

 // CRUD: Profile
 updateProfile: (profile: Partial<UserProfile>) => Promise<void>;

 // Timer
 activeTimer: ActiveTimerState | null;
 startTimer: (topicId: string, durationMinutes: number) => void;
 pauseTimer: () => void;
 resumeTimer: () => void;
 stopTimer: (completed?: boolean) => void;
 completingSessionData: { topicId: string; moduleId: string; durationMinutes: number } | null;
 closeCompletionDialog: () => void;
 finalizeStudySession: (understanding: UnderstandingRating, notes?: string) => Promise<void>;
}

export interface ActiveTimerState {
 topicId: string;
 moduleId: string;
 totalSeconds: number;
 remainingSeconds: number;
 isRunning: boolean;
 startTime: number;
}

// ============================================================
// INITIAL EMPTY STATE
// ============================================================

const EMPTY_STATE: AcademicState = {
 profile: {
 name: '',
 targetGrade: 75,
 reminderMinutes: 15,
 dailyTargetTopics: 2,
 criticalThreshold: 40,
 midSemesterTarget: 75,
 reviewIntervals: {
 weak: 1,
 developing: 3,
 good: 7,
 confident: 14,
 },
 },
 semester: {
 name: '',
 startDate: '',
 endDate: '',
 totalWeeks: 0,
 currentWeek: 1,
 },
 modules: [],
 topics: [],
 timetable: [],
 assessments: [],
 studySessions: [],
};

// ============================================================
// CONTEXT
// ============================================================

const AcademicContext = createContext<AcademicContextType | undefined>(undefined);

export const AcademicProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
 // ============================================================
 // STATE
 // ============================================================

 const [state, setState] = useState<AcademicState>(EMPTY_STATE);
 const [activeTab, setActiveTab] = useState<TabType>('today');
 const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
 const [currentDateStr] = useState<string>(() => new Date().toISOString().split('T')[0]);
 const [isLoading, setIsLoading] = useState(true);
 const [error, setError] = useState<string | null>(null);
 const [user, setUser] = useState<any>(null);
 const [profileId, setProfileId] = useState<string | null>(null);

 // Timer state
 const [activeTimer, setActiveTimer] = useState<ActiveTimerState | null>(null);
 const [completingSessionData, setCompletingSessionData] = useState<{
 topicId: string;
 moduleId: string;
 durationMinutes: number;
 } | null>(null);

 // ============================================================
 // AUTH FUNCTIONS
 // ============================================================

 const signIn = async (email: string, password: string): Promise<void> => {
 try {
 const { data, error } = await supabase.auth.signInWithPassword({
 email,
 password,
 });

 if (error) {
 if (error.message?.includes('Email not confirmed')) {
 throw new Error(' Please confirm your email before signing in. Check your inbox!');
 }
 if (error.status === 400) {
 throw new Error(' Invalid email or password. Please try again.');
 }
 throw error;
 }

 if (!data.user?.email_confirmed_at) {
 throw new Error(' Please confirm your email before signing in.');
 }

 } catch (err: any) {
 console.error('Sign in error:', err);
 throw err;
 }
 };

 const signUp = async (email: string, password: string): Promise<void> => {
 try {
 const { data, error } = await supabase.auth.signUp({
 email,
 password,
 options: {
 emailRedirectTo: window.location.origin,
 },
 });

 if (error) throw error;

 if (data.user && !data.user.email_confirmed_at) {
 console.log(' Confirmation email sent to:', email);
 }


 } catch (err: any) {
 console.error('Sign up error:', err);
 throw err;
 }
 };

 const signOut = async () => {
 await supabase.auth.signOut();
 setState(EMPTY_STATE);
 setProfileId(null);
 setUser(null);
 };

 // ============================================================
 // LOAD USER DATA
 // ============================================================

 const loadUserData = async (userId: string) => {
 try {
 setIsLoading(true);
 setError(null);

 // 1. Get profile
 const { data: profileData, error: profileError } = await supabase
 .from('profiles')
 .select('*')
 .eq('user_id', userId)
 .maybeSingle();

 if (profileError && profileError.code !== 'PGRST116') throw profileError;

 let profile = profileData;
 let semesters: any[] = [];
 let modules: any[] = [];
 let topics: any[] = [];
 let timetable: any[] = [];
 let assessments: any[] = [];
 let studySessions: any[] = [];

 // If profile exists, load everything
 if (profile) {
 setProfileId(profile.id);

 // 2. Get semester
 const { data: semesterData, error: semesterError } = await supabase
 .from('semesters')
 .select('*')
 .eq('profile_id', profile.id)
 .maybeSingle();

 if (semesterError && semesterError.code !== 'PGRST116') throw semesterError;
 semesters = semesterData ? [semesterData] : [];

 // 3. Get modules
 const { data: modulesData, error: modulesError } = await supabase
 .from('modules')
 .select('*')
 .eq('semester_id', semesters[0]?.id || '');

 if (modulesError && modulesError.code !== 'PGRST116') throw modulesError;
 modules = modulesData || [];

 // 4. Get topics
 if (modules.length > 0) {
 const moduleIds = modules.map((m: any) => m.id);
 const { data: topicsData, error: topicsError } = await supabase
 .from('topics')
 .select('*')
 .in('module_id', moduleIds);

 if (topicsError && topicsError.code !== 'PGRST116') throw topicsError;
 topics = topicsData || [];
 }

 // 5. Get timetable
 if (modules.length > 0) {
 const moduleIds = modules.map((m: any) => m.id);
 const { data: timetableData, error: timetableError } = await supabase
 .from('timetable')
 .select('*')
 .in('module_id', moduleIds);

 if (timetableError && timetableError.code !== 'PGRST116') throw timetableError;
 timetable = timetableData || [];
 }

 // 6. Get assessments
 if (modules.length > 0) {
 const moduleIds = modules.map((m: any) => m.id);
 const { data: assessmentsData, error: assessmentsError } = await supabase
 .from('assessments')
 .select('*')
 .in('module_id', moduleIds);

 if (assessmentsError && assessmentsError.code !== 'PGRST116') throw assessmentsError;
 assessments = assessmentsData || [];
 }

 // 7. Get study sessions
 if (topics.length > 0) {
 const topicIds = topics.map((t: any) => t.id);
 const { data: sessionsData, error: sessionsError } = await supabase
 .from('study_sessions')
 .select('*')
 .in('topic_id', topicIds);

 if (sessionsError && sessionsError.code !== 'PGRST116') throw sessionsError;
 studySessions = sessionsData || [];
 }
 }

 // Build state
 const newState: AcademicState = {
 profile: profile ? {
 name: profile.name || '',
 targetGrade: profile.target_grade || 75,
 reminderMinutes: profile.reminder_minutes || 15,
 dailyTargetTopics: profile.daily_target_topics || 2,
 criticalThreshold: profile.critical_threshold || 40,
 midSemesterTarget: profile.mid_semester_target || 75,
 reviewIntervals: profile.review_intervals || {
 weak: 1,
 developing: 3,
 good: 7,
 confident: 14,
 },
 } : EMPTY_STATE.profile,

 semester: semesters.length > 0 ? {
 name: semesters[0].name || '',
 startDate: semesters[0].start_date || '',
 endDate: semesters[0].end_date || '',
 totalWeeks: semesters[0].total_weeks || 0,
 currentWeek: semesters[0].current_week || 1,
 } : EMPTY_STATE.semester,

 modules: modules.map((m: any) => ({
 id: m.id,
 name: m.name,
 code: m.code,
 lecturer: m.lecturer || '',
 room: m.room || '',
 credits: m.credits || 20,
 targetGrade: m.target_grade || 75,
 color: m.color || '#ffffff',
 })),

 topics: topics.map((t: any) => ({
 id: t.id,
 moduleId: t.module_id,
 name: t.name,
 mastery: t.mastery as MasteryLevel || 'not_started',
 lastStudied: t.last_studied || undefined,
 nextReview: t.next_review || new Date().toISOString().split('T')[0],
 notes: t.notes || undefined,
 keyConcepts: t.key_concepts || undefined,
 problem: t.problem || undefined,
 })),

 timetable: timetable.map((s: any) => ({
 id: s.id,
 moduleId: s.module_id,
 day: s.day,
 startTime: s.start_time,
 endTime: s.end_time,
 lectureName: s.lecture_name || '',
 venue: s.venue,
 lecturer: s.lecturer || '',
 })),

 assessments: assessments.map((a: any) => ({
 id: a.id,
 moduleId: a.module_id,
 title: a.title,
 type: a.type,
 date: a.date,
 weight: a.weight || 20,
 scoreAchieved: a.score_achieved || undefined,
 status: a.status,
 notes: a.notes || undefined,
 })),

 studySessions: studySessions.map((s: any) => ({
 id: s.id,
 topicId: s.topic_id,
 moduleId: s.module_id,
 date: s.date || new Date().toISOString(),
 durationMinutes: s.duration_minutes || 0,
 understanding: s.understanding as UnderstandingRating || 'partial',
 notes: s.notes || undefined,
 })),
 };

 setState(newState);
 } catch (err: any) {
 setError(err.message);
 console.error('Error loading data:', err);
 } finally {
 setIsLoading(false);
 }
 };

 // ============================================================
 // AUTH LISTENER
 // ============================================================

 useEffect(() => {
 supabase.auth.getSession().then(({ data: { session } }) => {
 if (session?.user) {
 setUser(session.user);
 loadUserData(session.user.id);
 } else {
 setIsLoading(false);
 }
 });

 const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
 if (session?.user) {
 setUser(session.user);
 await loadUserData(session.user.id);
 } else {
 setUser(null);
 setState(EMPTY_STATE);
 setProfileId(null);
 setIsLoading(false);
 }
 });

 return () => {
 authListener?.subscription.unsubscribe();
 };
 }, []);

 // ============================================================
 // TIMER LOGIC
 // ============================================================

 useEffect(() => {
 if (!activeTimer || !activeTimer.isRunning) return;

 const interval = setInterval(() => {
 setActiveTimer((prev) => {
 if (!prev || !prev.isRunning) return prev;
 if (prev.remainingSeconds <= 1) {
 clearInterval(interval);
 setCompletingSessionData({
 topicId: prev.topicId,
 moduleId: prev.moduleId,
 durationMinutes: Math.round(prev.totalSeconds / 60),
 });
 return null;
 }
 return {
 ...prev,
 remainingSeconds: prev.remainingSeconds - 1,
 };
 });
 }, 1000);

 return () => clearInterval(interval);
 }, [activeTimer]);

 const startTimer = (topicId: string, durationMinutes: number) => {
 const topic = state.topics.find((t) => t.id === topicId);
 if (!topic) return;
 setActiveTimer({
 topicId,
 moduleId: topic.moduleId,
 totalSeconds: durationMinutes * 60,
 remainingSeconds: durationMinutes * 60,
 isRunning: true,
 startTime: Date.now(),
 });
 };

 const pauseTimer = () => {
 setActiveTimer((prev) => (prev ? { ...prev, isRunning: false } : null));
 };

 const resumeTimer = () => {
 setActiveTimer((prev) => (prev ? { ...prev, isRunning: true } : null));
 };

 const stopTimer = (completed: boolean = false) => {
 if (!activeTimer) return;
 if (completed) {
 const elapsedMinutes = Math.max(1, Math.round((activeTimer.totalSeconds - activeTimer.remainingSeconds) / 60));
 setCompletingSessionData({
 topicId: activeTimer.topicId,
 moduleId: activeTimer.moduleId,
 durationMinutes: elapsedMinutes,
 });
 }
 setActiveTimer(null);
 };

 const closeCompletionDialog = () => {
 setCompletingSessionData(null);
 };

 const finalizeStudySession = async (understanding: UnderstandingRating, notes?: string) => {
 if (!completingSessionData) return;
 const { topicId, moduleId, durationMinutes } = completingSessionData;

 let newMastery: MasteryLevel = 'weak';
 if (understanding === 'confident') newMastery = 'confident';
 else if (understanding === 'good') newMastery = 'good';
 else if (understanding === 'partial') newMastery = 'developing';
 else newMastery = 'weak';

 const nextReview = calculateNextReviewDate(newMastery, state.profile, new Date(currentDateStr));

 try {
 // 1. Update topic in database
 const { error: topicError } = await supabase
 .from('topics')
 .update({
 mastery: newMastery,
 last_studied: currentDateStr,
 next_review: nextReview,
 })
 .eq('id', topicId);

 if (topicError) throw topicError;

 // 2. Insert study session
 const { error: sessionError } = await supabase
 .from('study_sessions')
 .insert({
 topic_id: topicId,
 module_id: moduleId,
 date: new Date().toISOString(),
 duration_minutes: durationMinutes,
 understanding: understanding,
 notes: notes || '',
 });

 if (sessionError) throw sessionError;

 // 3. Update local state
 setState((prev) => ({
 ...prev,
 topics: prev.topics.map((t) =>
 t.id === topicId
 ? { ...t, mastery: newMastery, lastStudied: currentDateStr, nextReview }
 : t
 ),
 studySessions: [
 {
 id: `temp-${Date.now()}`,
 topicId,
 moduleId,
 date: new Date().toISOString(),
 durationMinutes,
 understanding,
 notes: notes || '',
 },
 ...prev.studySessions,
 ],
 }));

 setCompletingSessionData(null);
 } catch (err: any) {
 setError(err.message);
 console.error('Error saving study session:', err);
 }
 };

 // ============================================================
 // CRUD: MODULES
 // ============================================================

 const addModule = async (module: Omit<Module, 'id'>) => {
 try {
 // Get the semester ID from the current semester
 const { data: semesterData, error: semesterError } = await supabase
 .from('semesters')
 .select('id')
 .eq('profile_id', profileId)
 .maybeSingle();

 if (semesterError) throw semesterError;

 const { data, error } = await supabase
 .from('modules')
 .insert({
 semester_id: semesterData?.id || null,
 name: module.name,
 code: module.code,
 lecturer: module.lecturer || '',
 room: module.room || '',
 credits: module.credits || 20,
 target_grade: module.targetGrade || 75,
 color: module.color || '#ffffff',
 })
 .select()
 .single();

 if (error) throw error;

 const newModule: Module = {
 id: data.id,
 name: data.name,
 code: data.code,
 lecturer: data.lecturer || '',
 room: data.room || '',
 credits: data.credits || 20,
 targetGrade: data.target_grade || 75,
 color: data.color || '#ffffff',
 };

 setState((prev) => ({
 ...prev,
 modules: [...prev.modules, newModule],
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error adding module:', err);
 }
 };

 const updateModule = async (module: Module) => {
 try {
 const { error } = await supabase
 .from('modules')
 .update({
 name: module.name,
 code: module.code,
 lecturer: module.lecturer || '',
 room: module.room || '',
 credits: module.credits || 20,
 target_grade: module.targetGrade || 75,
 color: module.color || '#ffffff',
 })
 .eq('id', module.id);

 if (error) throw error;

 setState((prev) => ({
 ...prev,
 modules: prev.modules.map((m) => (m.id === module.id ? module : m)),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error updating module:', err);
 }
 };

 const deleteModule = async (id: string) => {
 try {
 const { error } = await supabase.from('modules').delete().eq('id', id);
 if (error) throw error;

 setState((prev) => ({
 ...prev,
 modules: prev.modules.filter((m) => m.id !== id),
 topics: prev.topics.filter((t) => t.moduleId !== id),
 timetable: prev.timetable.filter((s) => s.moduleId !== id),
 assessments: prev.assessments.filter((a) => a.moduleId !== id),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error deleting module:', err);
 }
 };

 // ============================================================
 // CRUD: TOPICS
 // ============================================================

 const addTopic = async (topic: Omit<Topic, 'id'>) => {
 try {
 const { data, error } = await supabase
 .from('topics')
 .insert({
 module_id: topic.moduleId,
 name: topic.name,
 mastery: topic.mastery || 'not_started',
 last_studied: topic.lastStudied || null,
 next_review: topic.nextReview,
 notes: topic.notes || null,
 key_concepts: topic.keyConcepts || [],
 problem: topic.problem || null,
 })
 .select()
 .single();

 if (error) throw error;

 const newTopic: Topic = {
 id: data.id,
 moduleId: data.module_id,
 name: data.name,
 mastery: data.mastery as MasteryLevel || 'not_started',
 lastStudied: data.last_studied || undefined,
 nextReview: data.next_review,
 notes: data.notes || undefined,
 keyConcepts: data.key_concepts || undefined,
 problem: data.problem || undefined,
 };

 setState((prev) => ({
 ...prev,
 topics: [...prev.topics, newTopic],
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error adding topic:', err);
 }
 };

 const updateTopic = async (topic: Topic) => {
 try {
 const { error } = await supabase
 .from('topics')
 .update({
 module_id: topic.moduleId,
 name: topic.name,
 mastery: topic.mastery,
 last_studied: topic.lastStudied || null,
 next_review: topic.nextReview,
 notes: topic.notes || null,
 key_concepts: topic.keyConcepts || [],
 problem: topic.problem || null,
 })
 .eq('id', topic.id);

 if (error) throw error;

 setState((prev) => ({
 ...prev,
 topics: prev.topics.map((t) => (t.id === topic.id ? topic : t)),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error updating topic:', err);
 }
 };

 const deleteTopic = async (id: string) => {
 try {
 const { error } = await supabase.from('topics').delete().eq('id', id);
 if (error) throw error;

 setState((prev) => ({
 ...prev,
 topics: prev.topics.filter((t) => t.id !== id),
 studySessions: prev.studySessions.filter((s) => s.topicId !== id),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error deleting topic:', err);
 }
 };

 const updateTopicMastery = async (topicId: string, mastery: MasteryLevel) => {
 const nextReview = calculateNextReviewDate(mastery, state.profile, new Date(currentDateStr));

 try {
 const { error } = await supabase
 .from('topics')
 .update({
 mastery: mastery,
 last_studied: currentDateStr,
 next_review: nextReview,
 })
 .eq('id', topicId);

 if (error) throw error;

 setState((prev) => ({
 ...prev,
 topics: prev.topics.map((t) =>
 t.id === topicId ? { ...t, mastery, lastStudied: currentDateStr, nextReview } : t
 ),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error updating mastery:', err);
 }
 };

 const updateTopicProblem = async (topicId: string, problem: string) => {
 try {
 const { error } = await supabase
 .from('topics')
 .update({ problem: problem.trim() || null })
 .eq('id', topicId);

 if (error) throw error;

 setState((prev) => ({
 ...prev,
 topics: prev.topics.map((t) =>
 t.id === topicId ? { ...t, problem: problem.trim() || undefined } : t
 ),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error updating problem:', err);
 }
 };

 // ============================================================
 // CRUD: TIMETABLE
 // ============================================================

 const addTimetableSlot = async (slot: Omit<TimetableSlot, 'id'>) => {
 try {
 const { data, error } = await supabase
 .from('timetable')
 .insert({
 module_id: slot.moduleId,
 day: slot.day,
 start_time: slot.startTime,
 end_time: slot.endTime,
 lecture_name: slot.lectureName || '',
 venue: slot.venue,
 lecturer: slot.lecturer || '',
 })
 .select()
 .single();

 if (error) throw error;

 const newSlot: TimetableSlot = {
 id: data.id,
 moduleId: data.module_id,
 day: data.day,
 startTime: data.start_time,
 endTime: data.end_time,
 lectureName: data.lecture_name || '',
 venue: data.venue,
 lecturer: data.lecturer || '',
 };

 setState((prev) => ({
 ...prev,
 timetable: [...prev.timetable, newSlot],
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error adding timetable slot:', err);
 }
 };

 const updateTimetableSlot = async (slot: TimetableSlot) => {
 try {
 const { error } = await supabase
 .from('timetable')
 .update({
 module_id: slot.moduleId,
 day: slot.day,
 start_time: slot.startTime,
 end_time: slot.endTime,
 lecture_name: slot.lectureName || '',
 venue: slot.venue,
 lecturer: slot.lecturer || '',
 })
 .eq('id', slot.id);

 if (error) throw error;

 setState((prev) => ({
 ...prev,
 timetable: prev.timetable.map((s) => (s.id === slot.id ? slot : s)),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error updating timetable slot:', err);
 }
 };

 const deleteTimetableSlot = async (id: string) => {
 try {
 const { error } = await supabase.from('timetable').delete().eq('id', id);
 if (error) throw error;

 setState((prev) => ({
 ...prev,
 timetable: prev.timetable.filter((s) => s.id !== id),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error deleting timetable slot:', err);
 }
 };

 // ============================================================
 // CRUD: ASSESSMENTS
 // ============================================================

 const addAssessment = async (assessment: Omit<Assessment, 'id'>) => {
 try {
 const { data, error } = await supabase
 .from('assessments')
 .insert({
 module_id: assessment.moduleId,
 title: assessment.title,
 type: assessment.type || 'Test',
 date: assessment.date,
 weight: assessment.weight || 20,
 score_achieved: assessment.scoreAchieved || null,
 status: assessment.status || 'upcoming',
 notes: assessment.notes || null,
 })
 .select()
 .single();

 if (error) throw error;

 const newAssessment: Assessment = {
 id: data.id,
 moduleId: data.module_id,
 title: data.title,
 type: data.type,
 date: data.date,
 weight: data.weight || 20,
 scoreAchieved: data.score_achieved || undefined,
 status: data.status,
 notes: data.notes || undefined,
 };

 setState((prev) => ({
 ...prev,
 assessments: [...prev.assessments, newAssessment],
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error adding assessment:', err);
 }
 };

 const updateAssessment = async (assessment: Assessment) => {
 try {
 const { error } = await supabase
 .from('assessments')
 .update({
 module_id: assessment.moduleId,
 title: assessment.title,
 type: assessment.type,
 date: assessment.date,
 weight: assessment.weight || 20,
 score_achieved: assessment.scoreAchieved || null,
 status: assessment.status,
 notes: assessment.notes || null,
 })
 .eq('id', assessment.id);

 if (error) throw error;

 setState((prev) => ({
 ...prev,
 assessments: prev.assessments.map((a) => (a.id === assessment.id ? assessment : a)),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error updating assessment:', err);
 }
 };

 const deleteAssessment = async (id: string) => {
 try {
 const { error } = await supabase.from('assessments').delete().eq('id', id);
 if (error) throw error;

 setState((prev) => ({
 ...prev,
 assessments: prev.assessments.filter((a) => a.id !== id),
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error deleting assessment:', err);
 }
 };

 // ============================================================
 // CRUD: STUDY SESSIONS
 // ============================================================

 const addStudySession = async (session: Omit<StudySession, 'id'>) => {
 try {
 const { data, error } = await supabase
 .from('study_sessions')
 .insert({
 topic_id: session.topicId,
 module_id: session.moduleId,
 date: session.date || new Date().toISOString(),
 duration_minutes: session.durationMinutes || 0,
 understanding: session.understanding || 'partial',
 notes: session.notes || null,
 })
 .select()
 .single();

 if (error) throw error;

 const newSession: StudySession = {
 id: data.id,
 topicId: data.topic_id,
 moduleId: data.module_id,
 date: data.date,
 durationMinutes: data.duration_minutes || 0,
 understanding: data.understanding as UnderstandingRating || 'partial',
 notes: data.notes || undefined,
 };

 setState((prev) => ({
 ...prev,
 studySessions: [newSession, ...prev.studySessions],
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error adding study session:', err);
 }
 };

 // ============================================================
 // CRUD: SEMESTER
 // ============================================================

 const updateSemester = async (semester: SemesterConfig) => {
 try {
 if (!profileId) {
 // Create new semester
 const { data, error } = await supabase
 .from('semesters')
 .insert({
 profile_id: profileId,
 name: semester.name || '',
 start_date: semester.startDate || '',
 end_date: semester.endDate || '',
 total_weeks: semester.totalWeeks || 0,
 current_week: semester.currentWeek || 1,
 })
 .select()
 .single();

 if (error) throw error;

 const newSemester: SemesterConfig = {
 name: data.name || '',
 startDate: data.start_date || '',
 endDate: data.end_date || '',
 totalWeeks: data.total_weeks || 0,
 currentWeek: data.current_week || 1,
 };

 setState((prev) => ({
 ...prev,
 semester: newSemester,
 }));
 } else {
 // Check if semester exists
 const { data: existingSemester, error: checkError } = await supabase
 .from('semesters')
 .select('id')
 .eq('profile_id', profileId)
 .maybeSingle();

 if (checkError) throw checkError;

 if (existingSemester) {
 // Update existing semester
 const { error } = await supabase
 .from('semesters')
 .update({
 name: semester.name || '',
 start_date: semester.startDate || '',
 end_date: semester.endDate || '',
 total_weeks: semester.totalWeeks || 0,
 current_week: semester.currentWeek || 1,
 })
 .eq('profile_id', profileId);

 if (error) throw error;
 } else {
 // Create new semester
 const { error } = await supabase
 .from('semesters')
 .insert({
 profile_id: profileId,
 name: semester.name || '',
 start_date: semester.startDate || '',
 end_date: semester.endDate || '',
 total_weeks: semester.totalWeeks || 0,
 current_week: semester.currentWeek || 1,
 });

 if (error) throw error;
 }

 setState((prev) => ({
 ...prev,
 semester,
 }));
 }
 } catch (err: any) {
 setError(err.message);
 console.error('Error updating semester:', err);
 }
 };

 // ============================================================
 // CRUD: PROFILE
 // ============================================================

 const updateProfile = async (profile: Partial<UserProfile>) => {
 try {
 // Build update object with correct column names
 const updateData: any = {};

 if (profile.name !== undefined) updateData.name = profile.name;
 if (profile.targetGrade !== undefined) updateData.target_grade = profile.targetGrade;
 if (profile.reminderMinutes !== undefined) updateData.reminder_minutes = profile.reminderMinutes;
 if (profile.dailyTargetTopics !== undefined) updateData.daily_target_topics = profile.dailyTargetTopics;
 if (profile.criticalThreshold !== undefined) updateData.critical_threshold = profile.criticalThreshold;
 if (profile.midSemesterTarget !== undefined) updateData.mid_semester_target = profile.midSemesterTarget;

 // Handle review intervals (store as JSON)
 if (profile.reviewIntervals !== undefined) {
 updateData.review_intervals = profile.reviewIntervals;
 }

 if (!profileId) {
 // Create new profile
 const { data, error } = await supabase
 .from('profiles')
 .insert({
 user_id: user?.id,
 ...updateData,
 })
 .select()
 .single();

 if (error) throw error;
 setProfileId(data.id);
 } else {
 // Update existing profile
 const { error } = await supabase
 .from('profiles')
 .update(updateData)
 .eq('id', profileId);

 if (error) throw error;
 }

 // Update local state
 setState((prev) => ({
 ...prev,
 profile: { ...prev.profile, ...profile },
 }));
 } catch (err: any) {
 setError(err.message);
 console.error('Error updating profile:', err);
 }
 };

 // ============================================================
 // PROVIDER
 // ============================================================

 return (
 <AcademicContext.Provider
 value={{
 state,
 activeTab,
 currentDateStr,
 isLoading,
 error,
 setActiveTab,
 selectedModuleId,
 setSelectedModuleId,
 user,
 signIn,
 signUp,
 signOut,
 addModule,
 updateModule,
 deleteModule,
 addTopic,
 updateTopic,
 deleteTopic,
 updateTopicMastery,
 updateTopicProblem,
 addTimetableSlot,
 updateTimetableSlot,
 deleteTimetableSlot,
 addAssessment,
 updateAssessment,
 deleteAssessment,
 addStudySession,
 updateSemester,
 updateProfile,
 activeTimer,
 startTimer,
 pauseTimer,
 resumeTimer,
 stopTimer,
 completingSessionData,
 closeCompletionDialog,
 finalizeStudySession,
 }}
 >
 {children}
 </AcademicContext.Provider>
 );
};

export const useAcademic = () => {
 const context = useContext(AcademicContext);
 if (!context) {
 throw new Error('useAcademic must be used within an AcademicProvider');
 }
 return context;
};