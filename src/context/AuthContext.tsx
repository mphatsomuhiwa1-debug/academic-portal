import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import {
  authService,
} from '../api/auth.service';

import type {
  LoginInput,
  RegisterInput,
  Student,
} from '../api/auth.api';

// ─── CONTEXT TYPES ─────────────────────────────────────

interface AuthContextType {
  user: Student | null;
  isLoading: boolean;
  error: string | null;

  register: (input: RegisterInput) => Promise<void>;
  verifyEmail: (token: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
}

// ─── CONTEXT ───────────────────────────────────────────

const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

// ─── PROVIDER ──────────────────────────────────────────

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Restore an existing browser session on startup.
  useEffect(() => {
    let isMounted = true;

    const restore = async () => {
      try {
        const student = await authService.restoreSession();

        if (isMounted) {
          setUser(student);
        }
      } catch {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void restore();

    return () => {
      isMounted = false;
    };
  }, []);

  // ─── REGISTRATION ──────────────────────────────────

  const register = async (input: RegisterInput) => {
    setError(null);

    try {
      await authService.register(input);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Registration failed. Please try again.';

      setError(message);
      throw err;
    }
  };

  // ─── EMAIL VERIFICATION ────────────────────────────

  const verifyEmail = async (token: string) => {
    setError(null);

    try {
      await authService.verifyEmail(token);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Email verification failed.';

      setError(message);
      throw err;
    }
  };

  const resendVerification = async (email: string) => {
    setError(null);

    try {
      await authService.resendVerification(email);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to resend verification email.';

      setError(message);
      throw err;
    }
  };

  // ─── PASSWORD RESET ────────────────────────────────

  const forgotPassword = async (email: string) => {
    setError(null);

    try {
      await authService.forgotPassword(email);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to process your request. Please try again.';

      setError(message);
      throw err;
    }
  };

  // ─── LOGIN ────────────────────────────────────────

  const login = async (input: LoginInput) => {
    setError(null);

    try {
      const student = await authService.login(input);
      setUser(student);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Login failed. Please try again.';

      setError(message);
      throw err;
    }
  };

  // ─── LOGOUT ───────────────────────────────────────

  const logout = async () => {
    setError(null);

    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  };

  const logoutAll = async () => {
    setError(null);

    try {
      await authService.logoutAll();
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        error,
        register,
        verifyEmail,
        resendVerification,
        forgotPassword,
        login,
        logout,
        logoutAll,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── CUSTOM HOOK ───────────────────────────────────────

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside an AuthProvider.',
    );
  }

  return context;
}