import './sidebar.css';

import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

export type NavigationTab = 'today' | 'syllabus' | 'study';

interface SidebarProps {
  activeTab: NavigationTab;
  onNavigate: (tab: NavigationTab) => void;
  collapsed: boolean;
  onToggle: () => void;
}

const navigationItems = [
  {
    id: 'today' as const,
    label: 'Today',
    description: 'Your daily overview',
    icon: LayoutDashboard,
  },
  {
    id: 'syllabus' as const,
    label: 'Syllabus',
    description: 'Your academic modules',
    icon: BookOpen,
  },
  {
    id: 'study' as const,
    label: 'Study',
    description: 'Your study workspace',
    icon: GraduationCap,
  },
];

export function Sidebar({
  activeTab,
  onNavigate,
  collapsed,
  onToggle,
}: SidebarProps) {
  return (
    <aside
      className={`study-sidebar ${collapsed ? 'is-collapsed' : ''}`}
      aria-label="Main navigation"
    >
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="sidebar-brand-mark">S</div>

        {!collapsed && (
          <div className="sidebar-brand-text">
            <span>Study Hub.</span>
            <small>STUDENT WORKSPACE</small>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="sidebar-navigation">
        {!collapsed && (
          <p className="sidebar-section-label">WORKSPACE</p>
        )}

        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
              title={collapsed ? item.label : undefined}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={19} strokeWidth={1.8} />

              {!collapsed && (
                <span className="sidebar-nav-copy">
                  <span>{item.label}</span>
                  <small>{item.description}</small>
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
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
            <PanelLeftClose size={18} />
          )}

          {!collapsed && <span>Collapse sidebar</span>}
        </button>

        {!collapsed && (
          <div className="sidebar-credit">
            POWERED BY <strong>METRICSLABS AFRICA</strong>
          </div>
        )}
      </div>
    </aside>
  );
}
