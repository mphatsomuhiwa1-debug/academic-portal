
import { useState } from 'react';
import { Sidebar, type NavigationTab } from './Sidebar';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { TodayHub } from '../today/TodayHub';
import { SyllabusView } from '../syllabus/SyllabusView';
import { StudyView } from '../study/StudyView';
import './layout.css';

export const AppLayout = () => {
  const [activeTab, setActiveTab] = useState<NavigationTab>('today');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="study-app-layout">
      <Header activeTab={activeTab} />

      <div className="study-app-body">
        <Sidebar
          activeTab={activeTab}
          onNavigate={setActiveTab}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((current) => !current)}
        />

        <main className="study-main-content">
          {activeTab === 'today' && <TodayHub />}
          {activeTab === 'syllabus' && <SyllabusView />}
          {activeTab === 'study' && <StudyView />}
        </main>
      </div>

      <MobileNav />
    </div>
  );
};
