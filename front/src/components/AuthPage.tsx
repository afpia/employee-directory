import { useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage } from '../api';
import type { User } from '../types';
import { Brand, Icon } from './Icon';
import { Field } from './Field';

export function AuthPage({ onLogin, notice }: { onLogin: (user: User) => void; notice: string }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setFields({});
    setBusy(true);
    try {
      const { user } = await api<{ user: User }>(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onLogin(user);
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError) setFields(err.fields);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-layout">
      <section className="auth-story">
        <Brand />
        <div className="story-copy">
          <span className="eyebrow">ЛЮДИ, С КОТОРЫМИ ВЫ РАБОТАЕТЕ</span>
          <h1>
            Хорошая работа
            <br />
            начинается
            <br />с команды<span>.</span>
          </h1>
          <p>
            Все коллеги, должности и отделы —<br />в одном простом справочнике.
          </p>
          <div className="story-illustration" aria-hidden="true">
            <div className="illustration-line">
              <i className="mock-avatar purple">АК</i>
              <div>
                <b />
                <span />
              </div>
              <em />
            </div>
            <div className="illustration-line">
              <i className="mock-avatar peach">МД</i>
              <div>
                <b />
                <span />
              </div>
              <em />
            </div>
            <div className="illustration-line">
              <i className="mock-avatar green">ЕС</i>
              <div>
                <b />
                <span />
              </div>
              <em />
            </div>
            <div className="illustration-check">
              <Icon name="check" size={17} /> Все на своих местах
            </div>
          </div>
        </div>
        <p className="story-footer">Меньше поисков. Больше совместной работы.</p>
      </section>
      <section className="auth-main" aria-label="Авторизация">
        <div className="auth-card">
          <div className="small-icon">
            <Icon name="people" size={25} />
          </div>
          <h2>{mode === 'login' ? 'С возвращением' : 'Присоединяйтесь к команде'}</h2>
          <p className="muted">
            {mode === 'login'
              ? 'Войдите, чтобы открыть справочник сотрудников.'
              : 'Создайте аккаунт, чтобы начать работу.'}
          </p>
          <div className="auth-tabs" aria-label="Способ входа">
            <button
              type="button"
              aria-pressed={mode === 'login'}
              disabled={busy}
              onClick={() => {
                setMode('login');
                setError('');
                setFields({});
              }}
            >
              Вход
            </button>
            <button
              type="button"
              aria-pressed={mode === 'register'}
              disabled={busy}
              onClick={() => {
                setMode('register');
                setError('');
                setFields({});
              }}
            >
              Регистрация
            </button>
          </div>
          {notice && !error && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          <form onSubmit={submit}>
            <Field
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@company.ru"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={254}
              error={fields.email}
              disabled={busy}
            />
            <div className="password-field">
              <Field
                id="password"
                label="Пароль"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Не менее 8 символов"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                maxLength={128}
                error={fields.password}
                hint={mode === 'register' ? 'От 8 до 128 символов.' : undefined}
                disabled={busy}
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
            {error && (
              <p className="error-banner" role="alert">
                {error}
              </p>
            )}
            <button className="button primary auth-submit" disabled={busy}>
              {busy ? 'Подождите…' : mode === 'login' ? 'Войти в аккаунт' : 'Создать аккаунт'}
              {!busy && <Icon name="arrow" size={18} />}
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
