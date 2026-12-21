import { createSimulatedToken } from './guard';
import type { AuthSession, UserRole } from './types';

const SESSION_KEY = 'vahtamarket_session_v1';

export function createSessionForRole(role: UserRole): AuthSession {
  if (role === 'admin') {
    return {
      token: createSimulatedToken('admin'),
      role: 'admin',
      userName: 'Екатерина (Рекрутер)',
    };
  }
  return {
    token: createSimulatedToken('candidate'),
    role: 'candidate',
    userName: 'Гость / Кандидат',
  };
}

export function loadSession(): AuthSession {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuthSession;
      if (parsed && (parsed.role === 'admin' || parsed.role === 'candidate') && parsed.token) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const initial = createSessionForRole('candidate');
  saveSession(initial);
  return initial;
}

export function saveSession(session: AuthSession): void {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}
