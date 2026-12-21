import { initializeApp, getApps, getApp } from '@firebase/app';
import {
  getAuth, onIdTokenChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, sendPasswordResetEmail, updateProfile, type User,
} from '@firebase/auth';
import type { AuthSession } from './api/types';

import { firebaseConfig } from './firebaseConfig';

export const firebaseConfigured = true;
const config = firebaseConfig;
const auth = firebaseConfigured ? getAuth(getApps().length ? getApp() : initializeApp(config)) : null;

export const guestSession: AuthSession = { token: null, role: 'guest', userName: 'Гость' };

function requireFirebase() {
  if (!auth) throw new Error('Firebase ещё не настроен.');
  return auth;
}

async function sessionForUser(user: User): Promise<AuthSession> {
  const result = await user.getIdTokenResult();
  return {
    token: result.token,
    firebaseUid: user.uid,
    role: result.claims.admin === true ? 'admin' : 'candidate',
    userName: user.displayName || user.email || 'Кандидат',
  };
}

export function watchFirebaseSession(onSession: (session: AuthSession) => void, onError: () => void) {
  if (!auth) { onSession(guestSession); return () => {}; }
  let revision = 0;
  const unsubscribe = onIdTokenChanged(auth, (user) => {
    const current = ++revision;
    if (!user) { onSession(guestSession); return; }
    void sessionForUser(user).then(session => {
      if (current === revision) onSession(session);
    }).catch(() => { if (current === revision) onError(); });
  }, onError);
  return () => { revision++; unsubscribe(); };
}

export async function signIn(email: string, password: string) {
  await signInWithEmailAndPassword(requireFirebase(), email, password);
}

export async function register(name: string, email: string, password: string) {
  const result = await createUserWithEmailAndPassword(requireFirebase(), email, password);
  await updateProfile(result.user, { displayName: name.trim() });
  // Refresh the displayed profile after it has been updated.
  await result.user.getIdToken(true);
}

export async function logOut() { await signOut(requireFirebase()); }
export async function resetPassword(email: string) { await sendPasswordResetEmail(requireFirebase(), email); }

export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code;
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'Неверный email или пароль.',
    'auth/email-already-in-use': 'Этот email уже зарегистрирован.',
    'auth/invalid-email': 'Введите корректный email.',
    'auth/weak-password': 'Пароль должен содержать не менее 6 символов.',
    'auth/too-many-requests': 'Слишком много попыток. Попробуйте позже.',
    'auth/network-request-failed': 'Проверьте подключение к интернету.',
    'auth/operation-not-allowed': 'Вход по email пока не включён в Firebase.',
  };
  return (code && messages[code]) || (error instanceof Error ? error.message : 'Не удалось выполнить вход.');
}
