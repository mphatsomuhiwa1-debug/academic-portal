import { useState } from 'react';
import { ChevronDown, LogOut, UserRound } from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../../theme/ThemeToggle';
import type { NavigationTab } from './Sidebar';

import './header.css';

interface HeaderProps {
  activeTab: NavigationTab;
}

const pageTitles: Record<NavigationTab, string> = {
  today: 'Today',
  syllabus: 'My Syllabus',
  study: 'Study Workspace',
  assessments: 'Assessments',
  revision: 'Revision',
  history: 'Study History',
};

export function Header({ activeTab }: HeaderProps) {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  const email = user?.email ?? 'Student';
  const initials = email
    .split('@')[0]
    .split(/[._\s-]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
  };

  return (
    <header className="study-header">
      <div className="header-page-info">
        <h1 className="header-page-title">
          {pageTitles[activeTab]}
        </h1>

        <p className="header-page-subtitle">
          Your academic workspace
        </p>
      </div>

      <div className="header-actions">
        <ThemeToggle />

        <div className="header-profile-wrapper">
          <button
            type="button"
            className={`header-profile-button ${
              profileOpen ? 'profile-open' : ''
            }`}
            onClick={() => setProfileOpen((current) => !current)}
            aria-expanded={profileOpen}
            aria-label="Open profile menu"
          >
            <span className="header-avatar">
              {initials || <UserRound size={18} />}
            </span>

            <span className="header-user-info">
              <span className="header-user-name">
                {email.split('@')[0]}
              </span>
              <span className="header-user-role">
                Student account
              </span>
            </span>

            <ChevronDown
              size={16}
              className={`header-profile-chevron ${
                profileOpen ? 'chevron-open' : ''
              }`}
            />
          </button>

          {profileOpen && (
            <>
              <button
                type="button"
                className="header-menu-backdrop"
                aria-label="Close profile menu"
                onClick={() => setProfileOpen(false)}
              />

              <div className="header-profile-menu">
                <div className="header-menu-user">
                  <span className="header-menu-email">
                    {email}
                  </span>
                </div>

                <div className="header-menu-divider" />

                <button
                  type="button"
                  className="header-menu-item logout-item"
                  onClick={handleLogout}
                >
                  <LogOut size={16} />
                  <span>Sign out</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}