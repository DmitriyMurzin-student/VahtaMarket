import { CheckCircle2, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { submitApplication, validatePromoCode } from '../api/controller';
import type { ApplicationDTO, AuthSession, VacancyDTO } from '../api/types';
import { formatRub } from '../utils/format';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: VacancyDTO[];
  onRemoveItem: (vacancyId: string) => void;
  onClearCart: () => void;
  session: AuthSession;
  onApplicationSubmitted: (app: ApplicationDTO) => void;
  onGoToMyApplications: () => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onRemoveItem,
  onClearCart,
  session,
  onApplicationSubmitted,
  onGoToMyApplications,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; bonus: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [candidateName, setCandidateName] = useState('');
  const [candidatePhone, setCandidatePhone] = useState('');
  const [candidateCity, setCandidateCity] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedApp, setSubmittedApp] = useState<ApplicationDTO | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const vacancyBonusSum = items.reduce((sum, item) => sum + item.promoBonus, 0);
  const totalBonus = vacancyBonusSum + (appliedPromo?.bonus ?? 0);

  const handleApplyPromo = () => {
    setPromoError(null);
    const res = validatePromoCode(promoInput);
    if (!res.ok) {
      setAppliedPromo(null);
      setPromoError(res.error);
      return;
    }
    setAppliedPromo({ code: res.data.code, bonus: res.data.bonus });
    setPromoError(null);
  };

  const handleClearPromo = () => {
    setPromoInput('');
    setAppliedPromo(null);
    setPromoError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // If user typed a promo code but didn't click Apply, validate it during submit too
    const codeToSend = appliedPromo?.code ?? (promoInput.trim() || undefined);

    const res = submitApplication(session, {
      candidateName,
      candidatePhone,
      candidateCity,
      vacancyIds: items.map((v) => v.id),
      promoCode: codeToSend,
    });

    if (!res.ok) {
      if (res.fieldErrors?.promoCode) {
        setPromoError(res.fieldErrors.promoCode);
      }
      setFormError(res.error);
      return;
    }

    setSubmittedApp(res.data);
    onApplicationSubmitted(res.data);
    onClearCart();
    setCandidateName('');
    setCandidatePhone('');
    setCandidateCity('');
    setPromoInput('');
    setAppliedPromo(null);
    setPromoError(null);
  };

  const handleCloseDrawer = () => {
    setSubmittedApp(null);
    setFormError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseDrawer();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="cart-drawer-title" className="text-lg font-bold text-slate-900">
            Список откликов ({items.length})
          </h2>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Закрыть список откликов"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {submittedApp ? (
            <div className="py-8 text-center">
              <CheckCircle2
                className="mx-auto mb-3 h-12 w-12 text-emerald-600"
                aria-hidden="true"
              />
              <h3 className="mb-1 text-xl font-bold text-slate-900">Заявка отправлена</h3>
              <p className="mb-5 text-sm text-slate-600">
                Рекрутер свяжется с вами по телефону{' '}
                <span className="font-mono font-medium text-slate-900">
                  {submittedApp.candidatePhone}
                </span>
                .
              </p>

              <div className="mb-6 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Номер заявки</span>
                  <span className="font-mono font-semibold text-slate-900">{submittedApp.id}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Кандидат</span>
                  <span className="font-medium text-slate-900">{submittedApp.candidateName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Вакансии</span>
                  <span className="text-right font-medium text-slate-900">
                    {submittedApp.vacancyTitles.length} шт.
                  </span>
                </div>
                {submittedApp.promoBonus > 0 && (
                  <div className="flex justify-between gap-2 border-t border-slate-200 pt-2">
                    <span className="text-slate-500">Бонус по промокоду</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      +{formatRub(submittedApp.promoBonus)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleCloseDrawer();
                    onGoToMyApplications();
                  }}
                  className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Перейти к моим откликам
                </button>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Вернуться в каталог
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="mb-2 text-sm font-semibold text-slate-900">
                Вы ещё не выбрали ни одной вакансии
              </p>
              <p className="mb-5 text-xs text-slate-500">
                Добавьте подходящие объекты из каталога, чтобы отправить единый отклик.
              </p>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Выбрать вакансии
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Selected vacancies */}
              <ul className="divide-y divide-slate-200 border-b border-slate-200">
                {items.map((vacancy) => (
                  <li key={vacancy.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {vacancy.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {vacancy.city} · {vacancy.rotationLabel} ·{' '}
                        <span className="font-mono text-slate-700 tabular-nums">
                          {formatRub(vacancy.shiftRate)}/смена
                        </span>
                      </div>
                      {vacancy.promoBonus > 0 && (
                        <div className="mt-0.5 text-xs font-medium text-emerald-700">
                          Бонус +{formatRub(vacancy.promoBonus)}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(vacancy.id)}
                      aria-label={`Удалить «${vacancy.title}» из списка откликов`}
                      className="shrink-0 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>

              {/* Promo code block */}
              <div>
                <label htmlFor="promo-code-input" className="mb-1.5 block text-xs font-medium text-slate-700">
                  Промокод на бонус
                </label>
                <div className="flex gap-2">
                  <input
                    id="promo-code-input"
                    type="text"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value);
                      setAppliedPromo(null);
                      setPromoError(null);
                    }}
                    placeholder="Например, BONUS5000"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase placeholder:normal-case placeholder:font-sans"
                  />
                  {appliedPromo ? (
                    <button
                      type="button"
                      onClick={handleClearPromo}
                      className="whitespace-nowrap shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Сбросить
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Применить
                    </button>
                  )}
                </div>
                {promoError && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                    {promoError}
                  </p>
                )}
                {appliedPromo && (
                  <p className="mt-1.5 text-xs font-medium text-emerald-700">
                    Промокод {appliedPromo.code} применён: +{formatRub(appliedPromo.bonus)} к бонусу
                  </p>
                )}
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Доступный: <span className="font-mono">BONUS5000</span> (+5 000 ₽) · Для проверки
                  ошибки: <span className="font-mono">EXPIRED</span>
                </p>
              </div>

              {/* Bonus Summary */}
              <div className="flex items-center justify-between border-y border-slate-200 py-3 text-sm">
                <span className="text-slate-600">Суммарный бонус по заявке</span>
                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                  {totalBonus > 0 ? `+${formatRub(totalBonus)}` : '0 ₽'}
                </span>
              </div>

              {/* Candidate form */}
              <form id="application-form" onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                <h3 className="text-sm font-semibold text-slate-900">Анкета кандидата</h3>

                <div>
                  <label htmlFor="candidate-name" className="mb-1 block text-xs font-medium text-slate-700">
                    Имя
                  </label>
                  <input
                    id="candidate-name"
                    type="text"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    placeholder="Иван Петров"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="candidate-phone" className="mb-1 block text-xs font-medium text-slate-700">
                    Телефон
                  </label>
                  <input
                    id="candidate-phone"
                    type="tel"
                    value={candidatePhone}
                    onChange={(e) => setCandidatePhone(e.target.value)}
                    placeholder="+7 (999) 123-45-67"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="candidate-city" className="mb-1 block text-xs font-medium text-slate-700">
                    Город проживания
                  </label>
                  <input
                    id="candidate-city"
                    type="text"
                    value={candidateCity}
                    onChange={(e) => setCandidateCity(e.target.value)}
                    placeholder="Самара"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                {formError && (
                  <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {formError}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {!submittedApp && items.length > 0 && (
          <div className="border-t border-slate-200 bg-white px-5 py-4">
            <button
              type="submit"
              form="application-form"
              className="w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
            >
              Отправить заявку
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
