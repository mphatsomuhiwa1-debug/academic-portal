
import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Eye,
  EyeOff,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../../theme/ThemeToggle';
import './auth.css';

type AuthMode = 'login' | 'register' | 'verification';

export function AuthScreen() {
  const {
    login,
    register,
    resendVerification,
    error: authError,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [localError, setLocalError] = useState('');

  const displayError = localError || authError;

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setLocalError('');
    setMessage('');
    setShowPassword(false);
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError('');
    setMessage('');
    setIsSubmitting(true);

    try {
      await login({ email: email.trim(), password });
    } catch {
      setLocalError('Unable to sign in. Please check your details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError('');
    setMessage('');

    if (password.length < 8) {
      setLocalError('Your password must contain at least 8 characters.');
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      });

      setMode('verification');
      setMessage('Your account has been created. Check your inbox for the verification email.');
    } catch {
      setLocalError('Unable to create your account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setLocalError('');
    setMessage('');
    setIsSubmitting(true);

    try {
      await resendVerification(email.trim());
      setMessage('If your account is awaiting verification, a new verification email has been sent.');
    } catch {
      setLocalError('Unable to resend the verification email. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-screen">
      <section className="auth-brand-panel">
        <header className="auth-brand-header">
          <div className="auth-brand-logo">
            <span className="auth-brand-logo-mark">
              <BookOpen size={21} />
            </span>
            <span>Study Hub.</span>
          </div>
        </header>

        <div className="auth-brand-content">
          <div className="auth-brand-eyebrow">
            <span>●</span>
            Your learning. Your progress.
          </div>

          <h1>
            Make room
            <br />
            for <span>greatness.</span>
          </h1>

          <p className="auth-brand-description">
            Your academic life deserves more than scattered notes and
            forgotten plans. Bring everything together and make every
            learning moment count.
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight">
              <div className="auth-highlight-icon">
                <BookOpen size={19} />
              </div>
              <div>
                <h3>Organise your studies</h3>
                <p>Bring your academic life into one organised workspace.</p>
              </div>
            </div>

            <div className="auth-highlight">
              <div className="auth-highlight-icon">
                <ShieldCheck size={19} />
              </div>
              <div>
                <h3>Track your progress</h3>
                <p>Understand your learning journey as it develops.</p>
              </div>
            </div>

            <div className="auth-highlight">
              <div className="auth-highlight-icon">
                <ArrowUpRight size={19} />
              </div>
              <div>
                <h3>Build better habits</h3>
                <p>Turn consistent learning into meaningful progress.</p>
              </div>
            </div>
          </div>
        </div>

        <footer className="auth-brand-footer">
          <span>BUILT WITH PURPOSE</span>
          <strong>METRICSLABS AFRICA</strong>
        </footer>
      </section>

      <main className="auth-panel">
        <div className="auth-panel-inner">
          <div className="auth-header-actions">
            <ThemeToggle />
          </div>

          {mode === 'login' && (
            <>
              <div className="auth-heading">
                <div className="auth-brand-eyebrow">WELCOME BACK</div>
                <h2>Good to see you.</h2>
                <p>Sign in and pick up where you left off.</p>
              </div>

              {displayError && (
                <div className="auth-error" role="alert">
                  {displayError}
                </div>
              )}

              <form className="auth-form" onSubmit={handleLogin}>
                <div className="auth-field">
                  <label htmlFor="login-email">Email address</label>
                  <input
                    className="auth-input"
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="login-password">Password</label>
                  <div className="auth-password-wrapper">
                    <input
                      className="auth-input"
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />

                    <button
                      className="auth-password-toggle"
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <button
                  className="auth-forgot-link"
                  type="button"
                  onClick={() =>
                    setLocalError(
                      'Password recovery is not available yet. We need to connect the secure recovery API first.'
                    )
                  }
                >
                  Forgot password?
                </button>

                <button
                  className="auth-submit-button"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Signing in...' : 'Sign in'}
                  <ArrowUpRight size={18} />
                </button>
              </form>

              <p className="auth-switch">
                New to Study Hub?{' '}
                <button type="button" onClick={() => switchMode('register')}>
                  Create account
                </button>
              </p>
            </>
          )}

          {mode === 'register' && (
            <>
              <button
                className="auth-forgot-link"
                type="button"
                onClick={() => switchMode('login')}
              >
                <ArrowLeft size={14} /> Back to sign in
              </button>

              <div className="auth-heading">
                <h2>Create your account.</h2>
                <p>Set up your personal academic workspace.</p>
              </div>

              {displayError && (
                <div className="auth-error" role="alert">
                  {displayError}
                </div>
              )}

              <form className="auth-form" onSubmit={handleRegister}>
                <div className="auth-form-row">
                  <div className="auth-field">
                    <label htmlFor="register-first-name">First name</label>
                    <input
                      className="auth-input"
                      id="register-first-name"
                      autoComplete="given-name"
                      placeholder="First name"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      required
                    />
                  </div>

                  <div className="auth-field">
                    <label htmlFor="register-last-name">Last name</label>
                    <input
                      className="auth-input"
                      id="register-last-name"
                      autoComplete="family-name"
                      placeholder="Last name"
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="auth-field">
                  <label htmlFor="register-email">Email address</label>
                  <input
                    className="auth-input"
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="register-password">Password</label>
                  <div className="auth-password-wrapper">
                    <input
                      className="auth-input"
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Create a password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />

                    <button
                      className="auth-password-toggle"
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <button
                  className="auth-submit-button"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Creating account...' : 'Create account'}
                  <ArrowUpRight size={18} />
                </button>
              </form>

              <p className="auth-switch">
                Already have an account?{' '}
                <button type="button" onClick={() => switchMode('login')}>
                  Sign in
                </button>
              </p>
            </>
          )}

          {mode === 'verification' && (
            <>
              <div className="auth-verification-icon">
                <MailCheck size={30} />
              </div>

              <div className="auth-heading">
                <div className="auth-brand-eyebrow">ONE LAST STEP</div>
                <h2>Check your inbox.</h2>
                <p>
                  We've sent an email verification link to complete your
                  Study Hub registration.
                </p>
              </div>

              <div className="auth-verification-details">
                <strong>{email}</strong>
                <p>
                  Open the email and follow its verification link. You can
                  then return here and sign in.
                </p>
              </div>

              {message && (
                <div className="auth-success" role="status">
                  {message}
                </div>
              )}

              {displayError && (
                <div className="auth-error" role="alert">
                  {displayError}
                </div>
              )}

              <button
                className="auth-submit-button"
                type="button"
                onClick={handleResendVerification}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Sending...' : 'Resend verification email'}
                <ArrowUpRight size={18} />
              </button>

              <p className="auth-switch">
                Already verified?{' '}
                <button type="button" onClick={() => switchMode('login')}>
                  Return to sign in
                </button>
              </p>
            </>
          )}

          <footer className="auth-panel-footer">
            <ShieldCheck size={14} />
            Your academic workspace. Your journey.
          </footer>
        </div>
      </main>
    </div>
  );
}
