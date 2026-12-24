import { initializeApp, getApps, getApp } from '@firebase/app';
import {
  getAuth, onIdTokenChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, sendEmailVerification, sendPasswordResetEmail, updateProfile, type User,
  confirmPasswordReset, verifyPasswordResetCode,
} from '@firebase/auth';
import type { AuthSession } from './api/types';

import { firebaseConfig } from './firebaseConfig';

export const firebaseConfigured = true;
const config = firebaseConfig;
const auth = firebaseConfigured ? getAuth(getApps().length ? getApp() : initializeApp(config)) : null;

export const guestSession: AuthSession = { token: null, role: 'guest', userName: 'Гость' };
const recruiterEmail = 'mmurzag@gmail.com';

function requireFirebase() {
  if (!auth) throw new Error('Firebase ещё не настроен.');
  return auth;
}

async function sessionForUser(user: User): Promise<AuthSession> {
  const result = await user.getIdTokenResult();
  const isRecruiter = typeof result.claims.email === 'string' &&
    result.claims.email.toLowerCase() === recruiterEmail;
  const isAdmin = result.claims.admin === true || (isRecruiter && result.claims.email_verified === true);
  return {
    token: result.token,
    firebaseUid: user.uid,
    role: isAdmin ? 'admin' : 'candidate',
    needsRecruiterVerification: isRecruiter && !isAdmin,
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

export async function resetPasswordFromLink(link: string, password: string): Promise<string> {
  const url = URL.canParse(link.trim()) ? new URL(link.trim()) : null;
  const code = url?.searchParams.get('oobCode');
  const mode = url?.searchParams.get('mode');
  if (url?.protocol !== 'https:' || !code || (mode !== null && mode !== 'resetPassword')) {
    throw new Error('Скопируйте полную ссылку для сброса пароля из письма.');
  }

  const auth = requireFirebase();
  const email = await verifyPasswordResetCode(auth, code);
  await confirmPasswordReset(auth, code, password);
  return email;
}

export async function verifyRecruiterEmail(sendLink: boolean) {
  const user = requireFirebase().currentUser;
  if (!user || user.email?.toLowerCase() !== recruiterEmail) {
    throw new Error('Войдите в аккаунт рекрутера.');
  }

  await user.reload();
  await user.getIdToken(true);
  if (user.emailVerified) return 'Почта подтверждена.';
  if (!sendLink) return 'Откройте ссылку из письма и проверьте снова.';

  await sendEmailVerification(user);
  return 'Письмо отправлено. Откройте ссылку и нажмите «Проверить подтверждение».';
}

export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code;
  const messages: Record<string, string> = {
    'auth/invalid-credential': 'Неверный email или пароль.',
    'auth/email-already-in-use': 'Этот email уже зарегистрирован.',
    'auth/invalid-email': 'Введите корректный email.',
    'auth/weak-password': 'Пароль должен содержать не менее 6 символов.',
    'auth/expired-action-code': 'Срок действия ссылки истёк. Запросите новое письмо.',
    'auth/invalid-action-code': 'Ссылка недействительна или уже использована. Запросите новое письмо.',
    'auth/too-many-requests': 'Слишком много попыток. Попробуйте позже.',
    'auth/network-request-failed': 'Проверьте подключение к интернету.',
    'auth/operation-not-allowed': 'Вход по email пока не включён в Firebase.',
  };
  return (code && messages[code]) || (error instanceof Error ? error.message : 'Не удалось выполнить вход.');
}
