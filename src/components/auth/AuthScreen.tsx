
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import './auth.css';
type AuthMode = 'login' | 'register';

export function AuthScreen() {
  const { login, register, error } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isRegistering = mode === 'register';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setLocalError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      if (isRegistering) {
        await register({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password,
        });

        setSuccess(
          'Your account has been created. Check your email for the verification link.'
        );

        setMode('login');
        setPassword('');
      } else {
        await login({
          email: email.trim(),
          password,
        });
      }
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = () => {
    setMode(isRegistering ? 'login' : 'register');
    setLocalError(null);
    setSuccess(null);
    setPassword('');
  };

  return (
    <main className="auth-page">

      {/* BRAND HEADER */}
      <header className="auth-header">
        <a href="/" className="auth-logo">
          <span className="auth-logo-mark">S</span>
          <span>Study Hub.</span>
        </a>

        <span className="auth-header-caption">
          A better way to manage your academic journey.
        </span>
      </header>

      {/* MAIN COMPOSITION */}
      <section className="auth-layout">

        {/* BRANDING */}
        <div className="auth-intro">

          <div className="auth-intro-content">
            <span className="auth-eyebrow">
              YOUR LEARNING. YOUR PROGRESS.
            </span>

            <h1>
              Make room
              <br />
              for <span>greatness.</span>
            </h1>

            <p>
              Your academic life deserves more than scattered
              notes and forgotten plans. Bring everything
              together and make every learning moment count.
            </p>

            <div className="auth-highlights">
              <div>
                <span className="auth-highlight-number">01</span>
                <span>Organise your studies</span>
              </div>

              <div>
                <span className="auth-highlight-number">02</span>
                <span>Track your progress</span>
              </div>

              <div>
                <span className="auth-highlight-number">03</span>
                <span>Build better habits</span>
              </div>
            </div>
          </div>




          <div className="auth-brand-credit">
            <span>......</span>
            <strong>METRICSLABS AFRICA</strong>
          </div>

        </div>

        {/* AUTHENTICATION */}
        <div className="auth-panel">

          <div className="auth-form-heading">
            <span>
              {isRegistering ? 'GET STARTED' : 'WELCOME BACK'}
            </span>

            <h2>
              {isRegistering
                ? 'Create your account.'
                : 'Good to see you.'}
            </h2>

            <p>
              {isRegistering
                ? 'Let’s create your personal learning space.'
                : 'Sign in and pick up where you left off.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">

            {isRegistering && (
              <div className="auth-name-fields">
                <div className="auth-field">
                  <label htmlFor="firstName">First name</label>
                  <input
                    id="firstName"
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    placeholder="First name"
                  />
                </div>

                <div className="auth-field">
                  <label htmlFor="lastName">Last name</label>
                  <input
                    id="lastName"
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    placeholder="Last name"
                  />
                </div>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                required
                maxLength={255}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="auth-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                required
                minLength={isRegistering ? 12 : undefined}
                maxLength={128}
                autoComplete={
                  isRegistering ? 'new-password' : 'current-password'
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
              />

              {isRegistering && (
                <small>At least 12 characters.</small>
              )}
            </div>

            {(localError || error) && (
              <div className="auth-message auth-error" role="alert">
                {localError || error}
              </div>
            )}

            {success && (
              <div className="auth-message auth-success" role="status">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="auth-submit"
            >
              <span>
                {isSubmitting
                  ? 'Please wait...'
                  : isRegistering
                    ? 'Create account'
                    : 'Sign in'}
              </span>

              {!isSubmitting && <span aria-hidden="true">↗</span>}
            </button>

          </form>

          <div className="auth-switch">
            {isRegistering
              ? 'Already have an account?'
              : "Don't have an account?"}

            <button type="button" onClick={switchMode}>
              {isRegistering ? 'Sign in' : 'Create account'}
            </button>
          </div>

          <div className="auth-panel-footer">
            Secure access to your academic workspace.
          </div>

        </div>

      </section>

    </main>
  );
}
