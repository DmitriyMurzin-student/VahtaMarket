import { Briefcase, LogIn, LogOut } from 'lucide-react';
import type { AuthSession } from '../api/types';

export type ActivePage = 'catalog' | 'my-applications' | 'admin';
interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  session: AuthSession;
  cartCount: number;
  onOpenCart: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({ activePage, onNavigate, session, cartCount, onOpenCart, onSignIn, onSignOut }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button onClick={() => onNavigate('catalog')} className="text-lg font-bold text-slate-900">ВахтаМаркет</button>
        <nav aria-label="Основная навигация" className="order-3 flex w-full flex-wrap gap-4 sm:order-none sm:w-auto">
          {([['catalog', 'Вакансии'], ['my-applications', 'Мои отклики'], ...(session.role === 'admin' ? [['admin', 'Кабинет рекрутера']] : [])] as [ActivePage, string][]).map(([page, label]) =>
            <button key={page} onClick={() => onNavigate(page)} aria-current={activePage === page ? 'page' : undefined}
              className={`text-sm font-medium ${activePage === page ? 'text-blue-700 underline underline-offset-4' : 'text-slate-600 hover:text-slate-900'}`}>{label}</button>
          )}
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          {session.firebaseUid ? <>
            <span className="max-w-36 truncate text-xs text-slate-600" title={session.userName}>{session.userName}</span>
            <button onClick={onSignOut} className="inline-flex items-center gap-1 text-sm text-slate-700"><LogOut size={16} /> Выйти</button>
          </> : <button onClick={onSignIn} className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700"><LogIn size={16} /> Войти / Регистрация</button>}
          <button onClick={onOpenCart} aria-label={`Открыть список откликов, выбрано ${cartCount}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">
            <Briefcase size={15} /> Отклики ({cartCount})
          </button>
        </div>
      </div>
    </header>
  );
}
