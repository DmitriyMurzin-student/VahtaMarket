import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { authErrorMessage, firebaseConfigured, register, resetPassword, signIn } from '../firebase';

type Mode = 'login' | 'register' | 'reset';

export function AuthDialog({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose, busy]);

  function changeMode(next: Mode) {
    setMode(next); setError(''); setNotice(''); setPassword('');
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(''); setNotice(''); setBusy(true);
    try {
      if (mode === 'reset') {
        await resetPassword(email.trim());
        setNotice('Письмо для восстановления пароля отправлено.');
      } else if (mode === 'register') {
        await register(name, email.trim(), password);
        onClose();
      } else {
        await signIn(email.trim(), password);
        onClose();
      }
    } catch (err) { setError(authErrorMessage(err)); }
    finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      onClick={e => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="auth-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="auth-title" className="text-xl font-bold text-slate-900">
            {mode === 'login' ? 'Вход' : mode === 'register' ? 'Регистрация' : 'Восстановление пароля'}
          </h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Закрыть"><X size={20} /></button>
        </div>
        {!firebaseConfigured && <p role="alert" className="mb-3 text-sm text-red-700">Firebase ещё не настроен.</p>}
        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && <label className="block text-sm font-medium">Имя
            <input autoFocus required minLength={2} value={name} onChange={e => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>}
          <label className="block text-sm font-medium">Email
            <input autoFocus={mode !== 'register'} type="email" autoComplete="email" required
              value={email} onChange={e => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          {mode !== 'reset' && <label className="block text-sm font-medium">Пароль
            <input type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required minLength={mode === 'register' ? 6 : undefined} value={password} onChange={e => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
          <button type="submit" disabled={busy || !firebaseConfigured}
            className="w-full rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50">
            {busy ? 'Подождите…' : mode === 'login' ? 'Войти' : mode === 'register' ? 'Создать аккаунт' : 'Отправить письмо'}
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-3 text-sm text-blue-700">
          {mode !== 'login' && <button onClick={() => changeMode('login')}>Вход</button>}
          {mode !== 'register' && <button onClick={() => changeMode('register')}>Регистрация</button>}
          {mode === 'login' && <button onClick={() => changeMode('reset')}>Забыли пароль?</button>}
        </div>
      </section>
    </div>
  );
}
