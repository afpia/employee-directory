import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../api';
import { getCurrentUser, logout } from '../services/authApi';
import type { User } from '../types';

interface SessionState {
  user: User | null;
  status: 'loading' | 'ready' | 'loggingOut' | 'error';
  errorMessage: string;
  notice: string;
}

const initialSession: SessionState = {
  user: null,
  status: 'loading',
  errorMessage: '',
  notice: '',
};

export function useAuth() {
  const [session, setSession] = useState(initialSession);
  const activeRequest = useRef<AbortController | null>(null);

  const refreshSession = useCallback(async () => {
    activeRequest.current?.abort();

    const controller = new AbortController();
    activeRequest.current = controller;

    setSession({ ...initialSession });

    try {
      const user = await getCurrentUser(controller.signal);

      if (!controller.signal.aborted) {
        setSession({ ...initialSession, user, status: 'ready' });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setSession({
          ...initialSession,
          status: 'error',
          errorMessage: getErrorMessage(error),
        });
      }
    }
  }, []);

  useEffect(() => {
    void refreshSession();

    return () => activeRequest.current?.abort();
  }, [refreshSession]);

  const handleLogin = useCallback((user: User) => {
    activeRequest.current?.abort();
    setSession({ ...initialSession, user, status: 'ready' });
  }, []);

  const handleSessionExpired = useCallback(() => {
    activeRequest.current?.abort();

    setSession({
      ...initialSession,
      status: 'ready',
      notice: 'Сессия завершилась. Войдите ещё раз.',
    });
  }, []);

  async function handleLogout() {
    setSession((current) => ({ ...current, status: 'loggingOut', errorMessage: '' }));

    try {
      await logout();

      setSession({ ...initialSession, status: 'ready' });
    } catch (error) {
      setSession((current) => ({
        ...current,
        status: 'ready',
        errorMessage: getErrorMessage(error),
      }));
    }
  }

  return {
    ...session,
    refreshSession,
    handleLogin,
    handleLogout,
    handleSessionExpired,
  };
}
