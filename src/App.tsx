import { Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { authErrorMessage, guestSession, logOut, verifyRecruiterEmail, watchFirebaseSession } from './firebase';
import { AuthDialog } from './components/AuthDialog';
import { listApplications, listVacancies } from './api/controller';
import {
  SECTORS,
  type ApplicationDTO,
  type AuthSession,
  type VacancyDTO,
  type VacancySector,
} from './api/types';
import { AdminPanel } from './components/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import { Header, type ActivePage } from './components/Header';
import { MyApplicationsView } from './components/MyApplicationsView';
import { VacancyCard } from './components/VacancyCard';
import { VacancyDetailModal } from './components/VacancyDetailModal';

const CART_KEY = 'vahtamarket_cart_v1';
const ownAppsKey = (uid: string) => `vahtamarket_own_apps_v2_${uid}`;

function loadOwnAppIds(uid?: string): string[] {
  if (!uid) return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(ownAppsKey(uid)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function loadCartIds(): string[] {
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveCartIds(ids: string[]): void {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [session, setSession] = useState<AuthSession>(guestSession);
  const [activePage, setActivePage] = useState<ActivePage>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState<VacancySector | 'Все'>('Все');

  const [cartIds, setCartIds] = useState<string[]>(() => loadCartIds());
  const [ownAppIds, setOwnAppIds] = useState<string[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [selectedVacancy, setSelectedVacancy] = useState<VacancyDTO | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState('');

  const triggerToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2600);
  }, []);

  useEffect(() => {
    saveCartIds(cartIds);
  }, [cartIds]);

  useEffect(() => watchFirebaseSession((next) => {
    setSession(next);
    setOwnAppIds(loadOwnAppIds(next.firebaseUid));
    if (!next.firebaseUid) {
      setActivePage('catalog');
      setIsCartOpen(false);
      setVerificationMessage('');
    } else if (next.role !== 'admin') {
      setActivePage(page => page === 'admin' ? 'catalog' : page);
    }
  }, () => triggerToast('Не удалось восстановить сессию Firebase.')), [triggerToast]);

  const handleSignOut = async () => {
    try {
      await logOut();
      triggerToast('Вы вышли из аккаунта');
    } catch {
      triggerToast('Не удалось выйти из аккаунта');
    }
  };

  const handleRecruiterVerification = async (sendLink: boolean) => {
    setVerificationBusy(true);
    try {
      setVerificationMessage(await verifyRecruiterEmail(sendLink));
    } catch (error) {
      setVerificationMessage(authErrorMessage(error));
    } finally {
      setVerificationBusy(false);
    }
  };

  const publicVacancies = useMemo<VacancyDTO[]>(() => {
    void refreshTick;
    const res = listVacancies(
      { search: searchQuery, sector: selectedSector, includeNonActive: false },
      session
    );
    return res.ok ? res.data : [];
  }, [searchQuery, selectedSector, session, refreshTick]);

  const allVacanciesForAdmin = useMemo<VacancyDTO[]>(() => {
    void refreshTick;
    const res = listVacancies({ includeNonActive: true }, session);
    return res.ok ? res.data : [];
  }, [session, refreshTick]);

  const allActiveVacancies = useMemo<VacancyDTO[]>(() => {
    void refreshTick;
    const res = listVacancies({ includeNonActive: false }, session);
    return res.ok ? res.data : [];
  }, [session, refreshTick]);

  const applications = useMemo<ApplicationDTO[]>(() => {
    void refreshTick;
    const res = listApplications(session, ownAppIds);
    return res.ok ? res.data : [];
  }, [session, refreshTick, ownAppIds]);

  const cartItems = useMemo<VacancyDTO[]>(() => {
    return cartIds
      .map((id) => allActiveVacancies.find((v) => v.id === id))
      .filter((v): v is VacancyDTO => Boolean(v));
  }, [cartIds, allActiveVacancies]);

  const handleToggleCart = (vacancy: VacancyDTO) => {
    setCartIds((prev) => {
      if (prev.includes(vacancy.id)) {
        triggerToast(`Удалено из откликов: ${vacancy.title}`);
        return prev.filter((id) => id !== vacancy.id);
      }
      triggerToast(`Добавлено к откликам: ${vacancy.title}`);
      return [...prev, vacancy.id];
    });
  };

  const handleRemoveCartItem = (vacancyId: string) => {
    setCartIds((prev) => prev.filter((id) => id !== vacancyId));
  };

  const handleClearCart = () => {
    setCartIds([]);
  };

  const handleDataChanged = () => {
    setRefreshTick((t) => t + 1);
  };

  const filterTabs: Array<VacancySector | 'Все'> = ['Все', ...SECTORS];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        activePage={activePage}
        onNavigate={setActivePage}
        session={session}
        cartCount={cartItems.length}
        onOpenCart={() => session.firebaseUid ? setIsCartOpen(true) : setIsAuthOpen(true)}
        onSignIn={() => setIsAuthOpen(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {session.needsRecruiterVerification && (
          <section aria-label="Подтверждение почты рекрутера" className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
            <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-slate-800">
              <p>Подтвердите почту, чтобы открыть кабинет рекрутера.</p>
              <div className="flex flex-wrap gap-4 text-blue-700">
                <button disabled={verificationBusy} onClick={() => void handleRecruiterVerification(true)}>
                  Отправить письмо
                </button>
                <button disabled={verificationBusy} onClick={() => void handleRecruiterVerification(false)}>
                  Проверить подтверждение
                </button>
              </div>
              <p role="status">{verificationMessage}</p>
            </div>
          </section>
        )}
        {activePage === 'catalog' && (
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            {/* Compact clean storefront hero */}
            <section className="mb-8 flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance] sm:text-4xl">
                  Вахтовые вакансии с понятной ставкой и условиями
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Сравните объекты, рассчитайте доход за смену и отправьте один отклик сразу на
                  несколько подходящих вакансий.
                </p>
              </div>
              <div className="text-xs text-slate-500 whitespace-nowrap">
                Промокод на бонус:{' '}
                <span className="font-mono font-semibold text-blue-700">BONUS5000</span> (+5 000 ₽)
              </div>
            </section>

            {/* Search & Sector Filter Bar */}
            <section
              aria-label="Поиск и фильтры вакансий"
              className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="relative w-full lg:max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск по названию или городу..."
                  aria-label="Поиск вакансий по названию или городу"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Очистить поиск"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                role="group"
                aria-label="Фильтр по сфере"
                className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 sm:flex-nowrap"
              >
                {filterTabs.map((sector) => {
                  const active = selectedSector === sector;
                  return (
                    <button
                      key={sector}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedSector(sector)}
                      className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sector}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Catalog Grid */}
            {publicVacancies.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                <p className="mb-2 text-base font-semibold text-slate-900">Вакансии не найдены</p>
                <p className="mb-5 text-sm text-slate-500">
                  Попробуйте изменить поисковый запрос или выбрать другую сферу.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedSector('Все');
                  }}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Сбросить фильтры
                </button>
              </div>
            ) : (
              <div
                data-testid="vacancy-grid"
                className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {publicVacancies.map((vacancy) => (
                  <VacancyCard
                    key={vacancy.id}
                    vacancy={vacancy}
                    inCart={cartIds.includes(vacancy.id)}
                    onOpenDetail={setSelectedVacancy}
                    onToggleCart={handleToggleCart}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activePage === 'my-applications' && (
          <MyApplicationsView
            applications={applications.filter(app => ownAppIds.includes(app.id))}
            isAdmin={session.role === 'admin'}
            onGoToCatalog={() => setActivePage('catalog')}
          />
        )}

        {activePage === 'admin' && session.role === 'admin' && (
          <AdminPanel
            session={session}
            onGoToCatalog={() => setActivePage('catalog')}
            vacancies={allVacanciesForAdmin}
            applications={applications}
            onDataChanged={handleDataChanged}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <span>ВахтаМаркет — учебный проект платформы вахтовых вакансий</span>
          <span>Данные сохраняются локально в браузере (localStorage)</span>
        </div>
      </footer>

      {selectedVacancy && (
        <VacancyDetailModal
          vacancy={selectedVacancy}
          inCart={cartIds.includes(selectedVacancy.id)}
          onClose={() => setSelectedVacancy(null)}
          onToggleCart={handleToggleCart}
        />
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        session={session}
        onApplicationSubmitted={(app) => {
          setOwnAppIds((previous) => {
            const next = [...new Set([...previous, app.id])];
            try {
              if (session.firebaseUid) window.localStorage.setItem(ownAppsKey(session.firebaseUid), JSON.stringify(next));
            } catch {
              // The current session still retains the IDs in memory.
            }
            return next;
          });
          handleDataChanged();
        }}
        onGoToMyApplications={() => setActivePage('my-applications')}
      />

      {isAuthOpen && <AuthDialog onClose={() => setIsAuthOpen(false)} />}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-10 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
