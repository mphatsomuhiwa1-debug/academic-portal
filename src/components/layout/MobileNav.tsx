import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  Repeat,
  History,
} from 'lucide-react';

import type { NavigationTab } from './Sidebar';
import './mobile-nav.css';

interface MobileNavProps {
  activeTab: NavigationTab;
  onNavigate: (tab: NavigationTab) => void;
}

const mobileItems = [
  { id: 'today', label: 'Today', icon: LayoutDashboard },
  { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
  { id: 'study', label: 'Study', icon: GraduationCap },
  { id: 'revision', label: 'Revision', icon: Repeat },
  { id: 'history', label: 'History', icon: History },
] as const;

export function MobileNav({
  activeTab,
  onNavigate,
}: MobileNavProps) {
  return (
    <nav className="mobile-nav-wrapper" aria-label="Mobile navigation">
      <div className="mobile-nav-pill">
        {mobileItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-item ${
                isActive ? 'mobile-nav-active' : ''
              }`}
              onClick={() => onNavigate(item.id)}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}