
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  PanelLeftClose,
  PanelLeftOpen,
  ClipboardList,
  Repeat,
  History,
} from 'lucide-react';

import './sidebar.css';

export type NavigationTab =
  | 'today'
  | 'syllabus'
  | 'study'
  | 'assessments'
  | 'revision'
  | 'history';

interface SidebarProps {
  activeTab: NavigationTab;
  onNavigate: (tab: NavigationTab) => void;
  collapsed: boolean;
  onToggle: () => void;
}

const navigationItems = [
  { id: 'today', label: 'Today', icon: LayoutDashboard },
  { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
  { id: 'study', label: 'Study', icon: GraduationCap },
  { id: 'assessments', label: 'Assessments', icon: ClipboardList },
  { id: 'revision', label: 'Revision', icon: Repeat },
  { id: 'history', label: 'History', icon: History },
] as const;

export function Sidebar({
  activeTab,
  onNavigate,
  collapsed,
  onToggle,
}: SidebarProps) {
  return (
    <aside
      className={`study-sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}
    >
      <div className="sidebar-top">
        <div className="sidebar-section-label">
          {!collapsed && 'WORKSPACE'}
        </div>

        <nav className="sidebar-navigation" aria-label="Main navigation">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`sidebar-nav-item ${
                  isActive ? 'active' : ''
                }`}
                title={collapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={19} strokeWidth={1.8} />

                {!collapsed && (
                  <span className="sidebar-nav-label">
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-brand-credit">
          {!collapsed && (
            <>
              <span>POWERED BY</span>
              <strong>METRICSLABS AFRICA</strong>
            </>
          )}
        </div>

        <button
          type="button"
          className="sidebar-collapse-button"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <PanelLeftOpen size={18} />
          ) : (
            <>
              <PanelLeftClose size={18} />
              <span>Collapse sidebar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
