import { Building2, Check, Plus } from 'lucide-react';
import { useState } from 'react';
import type { VacancyDTO } from '../api/types';
import { resolveVacancyImage } from '../utils/images';
import { formatConditionsList, formatRub } from '../utils/format';

interface VacancyCardProps {
  vacancy: VacancyDTO;
  inCart: boolean;
  onOpenDetail: (vacancy: VacancyDTO) => void;
  onToggleCart: (vacancy: VacancyDTO) => void;
}

export function VacancyCard({ vacancy, inCart, onOpenDetail, onToggleCart }: VacancyCardProps) {
  const [imgError, setImgError] = useState(false);
  const conditions = formatConditionsList(vacancy);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:border-slate-300">
      <button
        type="button"
        onClick={() => onOpenDetail(vacancy)}
        className="relative aspect-4/3 w-full overflow-hidden bg-slate-100 text-left"
        aria-label={`Подробнее о вакансии ${vacancy.title}`}
      >
        {!imgError && vacancy.imageUrl ? (
          <img
            src={resolveVacancyImage(vacancy.imageUrl)}
            alt={vacancy.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-blue-50 p-4 text-center text-slate-500">
            <Building2 className="mb-2 h-8 w-8 text-slate-400" aria-hidden="true" />
            <span className="text-xs font-medium">{vacancy.sector}</span>
          </div>
        )}
        {vacancy.promoLabel && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent px-3.5 pb-2.5 pt-6">
            <span className="text-xs font-semibold text-white">{vacancy.promoLabel}</span>
          </div>
        )}
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <span>{vacancy.sector}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{vacancy.city}</span>
        </div>

        <h3 className="mb-2 text-base font-semibold leading-snug text-slate-900">
          <button
            type="button"
            onClick={() => onOpenDetail(vacancy)}
            className="text-left transition-colors hover:text-blue-700"
          >
            {vacancy.title}
          </button>
        </h3>

        <div className="mb-4 text-xs text-slate-600">
          <span className="font-medium text-slate-700">Вахта {vacancy.rotationLabel}</span>
          {conditions.length > 0 && (
            <span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">
                ·
              </span>
              {conditions.join(' · ')}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-3.5">
          <div>
            <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
              {formatRub(vacancy.shiftRate)}
            </div>
            <div className="text-xs text-slate-500">за смену</div>
          </div>

          <button
            type="button"
            onClick={() => onToggleCart(vacancy)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              inCart
                ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                : 'bg-blue-700 text-white hover:bg-blue-800'
            }`}
            aria-label={
              inCart
                ? `Убрать вакансию «${vacancy.title}» из списка откликов`
                : `Добавить вакансию «${vacancy.title}» к откликам`
            }
          >
            {inCart ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span>В откликах</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>В отклики</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
