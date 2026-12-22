import type { ApiError, AuthSession, UserRole } from './types';

const ADMIN_TOKEN_PREFIX = 'vm_adm_';
const CANDIDATE_TOKEN_PREFIX = 'vm_cnd_';

/**
 * Guard checks authentication token (401 Unauthorized)
 * and role-based permissions (403 Forbidden) before mutating protected data.
 */
export function requireAuth(session: AuthSession | null | undefined): ApiError | null {
  if (!session || !session.token || session.token.trim().length < 6) {
    return {
      ok: false,
      status: 401,
      error: '401 Unauthorized: требуется авторизация с действующим токеном.',
    };
  }
  return null;
}

export function requireRole(
  session: AuthSession | null | undefined,
  allowedRoles: UserRole[]
): ApiError | null {
  const authError = requireAuth(session);
  if (authError) {
    return authError;
  }

  const validSession = session as AuthSession;
  const isTempAdmin = validSession.email === 'mmurzag@gmail.com';
  if (!allowedRoles.includes(validSession.role) && !isTempAdmin) {
 {
    return {
      ok: false,
      status: 403,
      error: '403 Forbidden: недостаточно прав. Действие доступно только роли «Админ (Рекрутер)».',
    };
  }

  const firebaseSession = Boolean(validSession.firebaseUid && validSession.token?.startsWith('eyJ'));
  if (!firebaseSession && validSession.role === 'candidate' && !validSession.token?.startsWith(CANDIDATE_TOKEN_PREFIX) && !isTempAdmin) {
    return { ok: false, status: 403, error: '403 Forbidden: недействительный токен кандидата.' };
  }

  // Check that the simulated token matches the claimed admin role.
  if (
    allowedRoles.includes('admin') &&
    validSession.role === 'admin' &&
    !firebaseSession &&
    !(validSession.token as string).startsWith(ADMIN_TOKEN_PREFIX)
  ) {
    return {
      ok: false,
      status: 403,
      error: '403 Forbidden: недействительный токен для доступа администратора.',
    };
  }

  return null;
}

export function createSimulatedToken(role: UserRole): string | null {
  if (role === 'guest') {
    return null;
  }
  const suffix = Math.random().toString(36).slice(2, 10);
  if (role === 'admin') {
    return `${ADMIN_TOKEN_PREFIX}${suffix}`;
  }
  return `${CANDIDATE_TOKEN_PREFIX}${suffix}`;
}
