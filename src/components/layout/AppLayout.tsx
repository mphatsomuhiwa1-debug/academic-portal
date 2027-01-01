
import { useState } from 'react';

import { Sidebar, type NavigationTab } from './Sidebar';
import { Header } from './Header';
import { MobileNav } from './MobileNav';

import { TodayHub } from '../today/TodayHub';
import { SyllabusView } from '../syllabus/SyllabusView';
import { StudyView } from '../study/StudyView';
import { AssessmentsView } from '../assessments/AssessmentsView';

import './layout.css';

export function AppLayout() {
  const [activeTab, setActiveTab] = useState<NavigationTab>('today');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const renderActiveView = () => {
    switch (activeTab) {
      case 'today':
        return <TodayHub />;

      case 'syllabus':
        return <SyllabusView />;

      case 'study':
        return <StudyView />;

      case 'assessments':
        return <AssessmentsView />;

      default:
        return <TodayHub />;
    }
  };

  return (
    <div className="study-app-layout">
      <Header activeTab={activeTab} />

      <div className="study-app-body">
        <Sidebar
          activeTab={activeTab}
          onNavigate={setActiveTab}
          collapsed={sidebarCollapsed}
          onToggle={() =>
            setSidebarCollapsed((current) => !current)
          }
        />

        <main className="study-main-content">
          <div
            key={activeTab}
            className="study-view-enter"
          >
            {renderActiveView()}
          </div>
        </main>
      </div>

      <MobileNav
        activeTab={activeTab}
        onNavigate={setActiveTab}
      />
    </div>
  );
}
