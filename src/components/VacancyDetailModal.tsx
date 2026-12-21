import { Building2, Calculator, Check, Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { calculateShiftEarnings } from '../api/handler';
import type { VacancyDTO } from '../api/types';
import { resolveVacancyImage } from '../utils/images';
import { formatConditionsList, formatRub } from '../utils/format';

interface VacancyDetailModalProps {
  vacancy: VacancyDTO;
  inCart: boolean;
  onClose: () => void;
  onToggleCart: (vacancy: VacancyDTO) => void;
}

export function VacancyDetailModal({
  vacancy,
  inCart,
  onClose,
  onToggleCart,
}: VacancyDetailModalProps) {
  const [shifts, setShifts] = useState(vacancy.defaultShifts);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setShifts(vacancy.defaultShifts);
    setImgError(false);
  }, [vacancy]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const calc = calculateShiftEarnings(vacancy.shiftRate, shifts, vacancy.promoBonus);
  const conditions = formatConditionsList(vacancy);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vacancy-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span>{vacancy.sector}</span>
              <span aria-hidden="true">·</span>
              <span>
                {vacancy.city}, {vacancy.region}
              </span>
              <span aria-hidden="true">·</span>
              <span>{vacancy.companyName}</span>
            </div>
            <h2
              id="vacancy-modal-title"
              className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
            >
              {vacancy.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно вакансии"
            className="shrink-0 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left content: Photo, description, conditions, requirements */}
            <div className="space-y-5 lg:col-span-7">
              <div className="aspect-4/3 w-full overflow-hidden rounded-xl bg-slate-100">
                {!imgError && vacancy.imageUrl ? (
                  <img
                    src={resolveVacancyImage(vacancy.imageUrl)}
                    alt={vacancy.title}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-slate-500">
                    <Building2 className="mb-2 h-10 w-10 text-slate-400" aria-hidden="true" />
                    <span className="text-sm">{vacancy.sector}</span>
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-900">Описание работы</h3>
                <p className="text-sm leading-relaxed text-slate-600">{vacancy.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-slate-200 py-4 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Длительность вахты</div>
                  <div className="font-semibold text-slate-900">{vacancy.rotationLabel}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">График</div>
                  <div className="font-medium text-slate-900">{vacancy.schedule}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-slate-500">Условия на объекте</div>
                  <div className="font-medium text-slate-900">
                    {conditions.length > 0 ? conditions.join(' · ') : 'Уточняются при отклике'}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-900">Требования</h3>
                <ul className="space-y-1.5 text-sm text-slate-600">
                  {vacancy.requirements.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right panel: Interactive Earnings Calculator & CTA */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 lg:sticky lg:top-0 lg:col-span-5">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Calculator className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <span>Калькулятор заработка</span>
              </div>

              <div className="mb-4 flex items-baseline justify-between border-b border-slate-200 pb-3">
                <span className="text-xs text-slate-600">Ставка за смену</span>
                <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {formatRub(vacancy.shiftRate)}
                </span>
              </div>

              <div className="mb-4">
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="shifts-range" className="text-xs font-medium text-slate-700">
                    Количество смен
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShifts((s) => Math.max(1, s - 1))}
                      aria-label="Уменьшить количество смен"
                      className="rounded-md border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {shifts}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShifts((s) => Math.min(Math.max(90, vacancy.defaultShifts), s + 1))}
                      aria-label="Увеличить количество смен"
                      className="rounded-md border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <input
                  id="shifts-range"
                  type="range"
                  min={1}
                  max={Math.max(90, vacancy.defaultShifts)}
                  step={1}
                  value={shifts}
                  onChange={(e) => setShifts(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer rounded-lg accent-blue-700"
                />

                <div className="mt-2.5 flex items-center gap-1.5">
                  {[30, 45, 60].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setShifts(preset)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        shifts === preset
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {preset} смен
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-4 text-sm">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Оплата за смены</span>
                  <span className="font-mono tabular-nums">{formatRub(calc.basePay)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Бонус по акции</span>
                  <span className="font-mono text-emerald-700 tabular-nums">
                    {calc.bonusTotal > 0 ? `+${formatRub(calc.bonusTotal)}` : '0 ₽'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
                  <span className="font-semibold text-slate-900">Итого на руки</span>
                  <span
                    data-testid="calculator-total"
                    className="font-mono text-2xl font-bold text-blue-700 tabular-nums"
                  >
                    {formatRub(calc.totalPay)}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-500">
                  При оформлении заявки можно добавить промокод{' '}
                  <span className="font-mono font-medium text-slate-700">BONUS5000</span> для
                  дополнительных +5 000 ₽ к бонусу.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onToggleCart(vacancy)}
                className={`mt-5 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
                  inCart
                    ? 'bg-slate-200 text-slate-900 hover:bg-slate-300'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
              >
                {inCart ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    <span>Уже в списке откликов</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Добавить к откликам</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
