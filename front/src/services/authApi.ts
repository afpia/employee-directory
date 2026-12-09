import { api, ApiError } from '../api';
import type { AuthMode, Credentials, User } from '../types';

export async function getCurrentUser(signal: AbortSignal): Promise<User | null> {
  try {
    const response = await api<{ user: User }>('/auth/me', { signal });

    return response.user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }

    throw error;
  }
}

export async function authenticate(mode: AuthMode, credentials: Credentials): Promise<User> {
  const response = await api<{ user: User }>(`/auth/${mode}`, {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

  return response.user;
}

export function logout(): Promise<void> {
  return api('/auth/logout', { method: 'POST', body: '{}' });
}
