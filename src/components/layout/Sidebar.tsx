import React from 'react';
import { useAcademic, type TabType } from '../../context/AcademicContext';
import { LayoutDashboard, BookOpen, Clock, Sparkles } from 'lucide-react';
import { getTopicsDueForReview } from '../../services/spacedRepetition';

export const Sidebar: React.FC = () => {
  const { state, activeTab, setActiveTab, currentDateStr } = useAcademic();

  const navItems: { id: TabType; label: string; icon: React.ElementType }[] = [
    { id: 'today', label: 'Today', icon: LayoutDashboard },
    { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
    { id: 'study', label: 'Study', icon: Clock },
  ];

  const dueReviews = getTopicsDueForReview(state.topics, currentDateStr).length;

  const totalTopics = state.topics.length;
  const masteredTopics = state.topics.filter(
    (t) => t.mastery === 'good' || t.mastery === 'confident'
  ).length;
  const masteryPercent = totalTopics > 0 ? Math.round((masteredTopics / totalTopics) * 100) : 0;

  return (
    <aside className="w-64 bg-[#0a0a0a] border-r border-[#1a1a1a] flex flex-col justify-between p-4 shrink-0 hidden md:flex min-h-[calc(100vh-4rem)]">
      <div className="space-y-6">
        {/* Semester Snapshot */}
        <div className="p-3 bg-[#141414] rounded-xl border border-[#1a1a1a]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-white/40">
            {state.semester.name || 'No Semester Set'}
          </div>
          {state.semester.totalWeeks > 0 && (
            <div className="text-sm font-bold text-white mt-0.5">
              Week {state.semester.currentWeek} of {state.semester.totalWeeks}
            </div>
          )}
          <div className="text-xs text-white/40 font-medium mt-0.5">
            {state.modules.length} Modules · {totalTopics} Topics
          </div>
          {totalTopics > 0 && (
            <div className="mt-2">
              <div className="flex justify-between text-[10px] text-white/30">
                <span>Mastery</span>
                <span>{masteryPercent}%</span>
              </div>
              <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-white h-full rounded-full transition-all duration-300"
                  style={{ width: `${masteryPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            let badge: string | undefined;
            if (item.id === 'today' && dueReviews > 0) {
              badge = `${dueReviews} due`;
            }

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-white text-black'
                    : 'text-white/60 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-black' : 'text-white/40'}`} />
                  <span>{item.label}</span>
                </div>

                {badge && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-white/10 text-white/80">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="pt-4 border-t border-white/5 text-xs">
        <div className="p-3 bg-white/5 rounded-xl border border-white/5">
          <div className="flex items-center justify-between text-white font-bold">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-white/40" />
              <span className="text-white/60">Target</span>
            </span>
            <span className="text-white">{state.profile.targetGrade || 70}%</span>
          </div>
          <p className="text-[11px] text-white/30 mt-1">
            {state.profile.name ? `Welcome, ${state.profile.name}` : 'Set up your profile'}
          </p>
        </div>
      </div>
    </aside>
  );
};