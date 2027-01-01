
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
};

export function Header({ activeTab }: HeaderProps) {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  const firstName = user?.firstName ?? 'Student';
  const lastName = user?.lastName ?? '';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
  };

  return (
    <header className="study-header">
      <div className="header-page-info">
        <span className="header-brand">Study Hub.</span>
        <span className="header-separator">/</span>
        <h1>{pageTitles[activeTab]}</h1>
      </div>

      <div className="header-actions">
        <ThemeToggle />

        <div className="header-profile-container">
          <button
            type="button"
            className="header-profile-button"
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
            aria-label="Open student profile menu"
          >
            <div className="header-avatar">
              {initials || <UserRound size={17} />}
            </div>

            <div className="header-user-info">
              <span>{firstName} {lastName}</span>
              <small>Student account</small>
            </div>

            <ChevronDown
              size={15}
              className={`header-chevron ${profileOpen ? 'open' : ''}`}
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
                  <strong>{firstName} {lastName}</strong>
                  <span>{user?.email}</span>
                </div>

                <div className="header-menu-divider" />

                <button
                  type="button"
                  className="header-logout-button"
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
