import { useState } from 'react';
import { loginUser, registerUser } from '../api/authApi';

export function AuthPage({ mode, onModeChange, onAuthenticated }) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const switchMode = (nextMode) => {
    setError('');
    setPassword('');
    setConfirmPassword('');
    onModeChange(nextMode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError('name must be at least 2 characters');
      return;
    }

    if (password.length < 4) {
      setError('password must be at least 4 characters');
      return;
    }

    if (isRegister && password !== confirmPassword) {
      setError('passwords do not match');
      return;
    }

    setIsSubmitting(true);
    try {
      const user = isRegister
        ? await registerUser({ name: trimmedName, password, confirmPassword })
        : await loginUser({ name: trimmedName, password });
      onAuthenticated(user);
    } catch (err) {
      setError(err.message || 'authentication failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-stage" aria-label={isRegister ? 'Register' : 'Login'}>
      <div className="auth-poster-head">
        <p className="auth-kicker">
          {isRegister ? '(02 / new pass)' : '(01 / member access)'}
        </p>

        <h1 className="auth-headline">
          <span className="auth-headline-line">
            <span>{isRegister ? 'claim' : 'enter'}</span>
            <span className="auth-inline-badge" aria-hidden="true">
              {isRegister ? '+' : '→'}
            </span>
            <span>your</span>
          </span>
          <span className="auth-headline-line">
            <span>ticket</span>
            <span className="auth-inline-tag">
              [{isRegister ? 'pass' : 'reel'}]
            </span>
            <span>now</span>
          </span>
        </h1>
      </div>

      <div className="auth-panel">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab-btn${!isRegister ? ' is-active' : ''}`}
            onClick={() => switchMode('login')}
            disabled={isSubmitting}
          >
            [ login ]
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab-btn${isRegister ? ' is-active' : ''}`}
            onClick={() => switchMode('register')}
            disabled={isSubmitting}
          >
            [ register ]
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="auth-name" className="auth-label">
              <span>(1)</span> Name
            </label>
            <input
              id="auth-name"
              name="name"
              type="text"
              autoComplete="username"
              placeholder="your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
              required
              className="auth-input"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password" className="auth-label">
              <span>(2)</span> Password
            </label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              required
              className="auth-input"
            />
          </div>

          {isRegister && (
            <div className="auth-field">
              <label htmlFor="auth-confirm-password" className="auth-label">
                <span>(3)</span> Confirm Password
              </label>
              <input
                id="auth-confirm-password"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isSubmitting}
                required
                className="auth-input"
              />
            </div>
          )}

          {error && (
            <p className="auth-error" role="alert">
              (error: {error})
            </p>
          )}

          <div className="auth-submit-row">
            <button
              type="submit"
              className="auth-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? isRegister
                  ? 'creating pass...'
                  : 'entering reel...'
                : isRegister
                  ? 'create pass →'
                  : 'open album →'}
            </button>

            <button
              type="button"
              className="auth-switch-link"
              onClick={() => switchMode(isRegister ? 'login' : 'register')}
              disabled={isSubmitting}
            >
              {isRegister
                ? '(already have a pass? login)'
                : '(no pass yet? register)'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
