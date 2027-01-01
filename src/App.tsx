
import { ThemeProvider } from './theme/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocalAcademicProvider } from './context/LocalAcademicContext';
import { AuthScreen } from './components/auth/AuthScreen';

function AppContent() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-primary)] flex items-center justify-center">
        Preparing your workspace...
      </main>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-primary)] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-3xl font-semibold">
          Welcome, {user.firstName}.
        </h1>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          Your academic workspace is ready.
        </p>
      </div>
    </main>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <LocalAcademicProvider>
          <AppContent />
        </LocalAcademicProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
