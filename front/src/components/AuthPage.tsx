import { useState, type FormEvent } from 'react';
import { emptySubmission, getFailedSubmission } from '../forms';
import { authenticate } from '../services/authApi';
import type { AuthMode, Credentials, User } from '../types';
import { AuthStory } from './AuthStory';
import { Field } from './Field';
import { Icon } from './Icon';

interface AuthPageProps {
  onLogin: (user: User) => void;
  notice: string;
}

export function AuthPage({ onLogin, notice }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [credentials, setCredentials] = useState<Credentials>({ email: '', password: '' });
  const [submission, setSubmission] = useState(emptySubmission);
  const [showPassword, setShowPassword] = useState(false);

  const isRegistration = mode === 'register';
  const submitLabel = isRegistration ? 'Создать аккаунт' : 'Войти в аккаунт';

  function handleModeChange(nextMode: AuthMode) {
    setMode(nextMode);
    setSubmission(emptySubmission);
  }

  function handleFieldChange(field: keyof Credentials, value: string) {
    setCredentials((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmission({ ...emptySubmission, isSubmitting: true });

    try {
      const user = await authenticate(mode, credentials);

      onLogin(user);
    } catch (error) {
      setSubmission(getFailedSubmission(error));
    }
  }

  return (
    <main className="auth-layout">
      <AuthStory />
      <section className="auth-main" aria-label="Авторизация">
        <div className="auth-card">
          <div className="small-icon">
            <Icon name="people" size={25} />
          </div>

          <h2>{!isRegistration ? 'С возвращением' : 'Присоединяйтесь к команде'}</h2>
          <p className="muted">
            {!isRegistration
              ? 'Войдите, чтобы открыть справочник сотрудников.'
              : 'Создайте аккаунт, чтобы начать работу.'}
          </p>

          <div className="auth-tabs" aria-label="Способ входа">
            <button
              type="button"
              aria-pressed={!isRegistration}
              disabled={submission.isSubmitting}
              onClick={() => handleModeChange('login')}
            >
              Вход
            </button>

            <button
              type="button"
              aria-pressed={isRegistration}
              disabled={submission.isSubmitting}
              onClick={() => handleModeChange('register')}
            >
              Регистрация
            </button>
          </div>
          {notice && !submission.errorMessage && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          <form onSubmit={handleSubmit}>
            <Field
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@company.ru"
              value={credentials.email}
              onChange={(event) => handleFieldChange('email', event.target.value)}
              required
              maxLength={254}
              error={submission.fieldErrors.email}
              disabled={submission.isSubmitting}
            />
            <div className="password-field">
              <Field
                id="password"
                label="Пароль"
                type={showPassword ? 'text' : 'password'}
                autoComplete={!isRegistration ? 'current-password' : 'new-password'}
                placeholder="Не менее 8 символов"
                value={credentials.password}
                onChange={(event) => handleFieldChange('password', event.target.value)}
                required
                minLength={8}
                maxLength={128}
                error={submission.fieldErrors.password}
                hint={isRegistration ? 'От 8 до 128 символов.' : undefined}
                disabled={submission.isSubmitting}
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                <Icon name="eye" size={18} />
              </button>
            </div>
            {submission.errorMessage && (
              <p className="error-banner" role="alert">
                {submission.errorMessage}
              </p>
            )}
            <button className="button primary auth-submit" disabled={submission.isSubmitting}>
              {submission.isSubmitting ? 'Подождите…' : submitLabel}
              {!submission.isSubmitting && <Icon name="arrow" size={18} />}
            </button>
          </form>
          <div className="auth-footnote">
            <Icon name="lock" size={15} /> Справочник доступен только после входа
          </div>
        </div>
        <span className="auth-bottom">Команда · Справочник сотрудников</span>
      </section>
    </main>
  );
}
