import React from 'react';
import { useAcademic } from '../../context/AcademicContext';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { TodayHub } from '../today/TodayHub';
import { SyllabusView } from '../syllabus/SyllabusView';
import { StudyView } from '../study/StudyView';

export const AppLayout: React.FC = () => {
  const { activeTab } = useAcademic();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Header - Always visible */}
      <Header />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Desktop only */}
        <Sidebar />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {activeTab === 'today' && <TodayHub />}
          {activeTab === 'syllabus' && <SyllabusView />}
          {activeTab === 'study' && <StudyView />}
        </main>
      </div>

      {/* Mobile Navigation - Bottom */}
      <MobileNav />
    </div>
  );
};