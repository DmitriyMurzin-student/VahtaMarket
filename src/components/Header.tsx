import { Briefcase, ShieldCheck, User } from 'lucide-react';
import type { AuthSession, UserRole } from '../api/types';

export type ActivePage = 'catalog' | 'my-applications' | 'admin';

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  session: AuthSession;
  onSwitchRole: (role: UserRole) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Header({
  activePage,
  onNavigate,
  session,
  onSwitchRole,
  cartCount,
  onOpenCart,
}: HeaderProps) {
  const isAdmin = session.role === 'admin';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8">
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="whitespace-nowrap shrink-0 text-left text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-blue-700"
        >
          ВахтаМаркет
        </button>

        <nav aria-label="Основная навигация" className="hidden items-center gap-6 md:flex">
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className={`whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors ${
              activePage === 'catalog'
                ? 'border-b-2 border-blue-700 text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Вакансии
          </button>
          <button
            type="button"
            onClick={() => onNavigate('my-applications')}
            className={`whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors ${
              activePage === 'my-applications'
                ? 'border-b-2 border-blue-700 text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Мои отклики
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors ${
              activePage === 'admin'
                ? 'border-b-2 border-blue-700 text-blue-700'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Кабинет рекрутера
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0 sm:gap-3">
          {/* Desktop role switcher */}
          <div
            role="group"
            aria-label="Переключение роли"
            className="hidden items-center rounded-lg bg-slate-100 p-0.5 sm:flex"
          >
            <button
              type="button"
              onClick={() => onSwitchRole('candidate')}
              aria-pressed={!isAdmin}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                !isAdmin
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Гость / Кандидат</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchRole('admin')}
              aria-pressed={isAdmin}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                isAdmin
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Админ (Рекрутер)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 sm:px-4"
            aria-label={`Открыть список откликов, выбрано ${cartCount}`}
          >
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Отклики</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation + role switcher row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2 md:hidden">
        <nav aria-label="Мобильная навигация" className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className={`whitespace-nowrap shrink-0 text-xs font-medium ${
              activePage === 'catalog'
                ? 'text-blue-700 underline underline-offset-4'
                : 'text-slate-600'
            }`}
          >
            Вакансии
          </button>
          <button
            type="button"
            onClick={() => onNavigate('my-applications')}
            className={`whitespace-nowrap shrink-0 text-xs font-medium ${
              activePage === 'my-applications'
                ? 'text-blue-700 underline underline-offset-4'
                : 'text-slate-600'
            }`}
          >
            Мои отклики
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`whitespace-nowrap shrink-0 text-xs font-medium ${
              activePage === 'admin'
                ? 'text-blue-700 underline underline-offset-4'
                : 'text-slate-600'
            }`}
          >
            Рекрутер
          </button>
        </nav>

        <div
          role="group"
          aria-label="Переключение роли"
          className="flex items-center rounded-lg bg-slate-100 p-0.5 sm:hidden"
        >
          <button
            type="button"
            onClick={() => onSwitchRole('candidate')}
            aria-pressed={!isAdmin}
            className={`whitespace-nowrap shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
              !isAdmin ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Кандидат
          </button>
          <button
            type="button"
            onClick={() => onSwitchRole('admin')}
            aria-pressed={isAdmin}
            className={`whitespace-nowrap shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
              isAdmin ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            Админ
          </button>
        </div>
      </div>
    </header>
  );
}
