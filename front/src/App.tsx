import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, errorMessage } from './api';
import type { User } from './types';
import { AuthPage } from './components/AuthPage';
import { DirectoryPage } from './components/DirectoryPage';
import { Brand } from './components/Icon';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const onExpired = useCallback(() => {
    setUser(null);
    setNotice('Сессия завершилась. Войдите ещё раз.');
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setChecking(true);
    setError('');
    api<{ user: User }>('/auth/me', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setUser(data.user);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) setUser(null);
        else setError(errorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false);
      });
    return () => controller.abort();
  }, [revision]);

  if (checking || error)
    return (
      <main className="app-loading">
        <Brand />
        {error ? (
          <>
            <p className="error-banner" role="alert">
              {error}
            </p>
            <button className="button primary" onClick={() => setRevision((value) => value + 1)}>
              Повторить попытку
            </button>
          </>
        ) : (
          <p role="status">
            <span className="spinner" />
            Открываем пространство…
          </p>
        )}
      </main>
    );
  return user ? (
    <DirectoryPage
      user={user}
      onLogout={() => {
        setUser(null);
        setNotice('');
      }}
      onExpired={onExpired}
    />
  ) : (
    <AuthPage
      notice={notice}
      onLogin={(nextUser) => {
        setUser(nextUser);
        setNotice('');
      }}
    />
  );
}
