import { APPLICATION_STATUS_LABELS, type ApplicationDTO, type ApplicationStatus } from '../api/types';
import { formatDateRu, formatRub } from '../utils/format';

interface MyApplicationsViewProps {
  applications: ApplicationDTO[];
  isAdmin: boolean;
  onGoToCatalog: () => void;
}

const STATUS_TEXT_CLASS: Record<ApplicationStatus, string> = {
  pending: 'text-amber-700',
  interview: 'text-blue-700',
  approved: 'text-emerald-700',
  rejected: 'text-red-700',
};

export function MyApplicationsView({
  applications,
  isAdmin,
  onGoToCatalog,
}: MyApplicationsViewProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Мои отклики
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Сейчас включён режим «Админ» — отображаются служебные заметки рекрутера.'
              : 'Внутренние заметки рекрутера скрыты на уровне Presenter для роли «Гость / Кандидат».'}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToCatalog}
          className="whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
        >
          К каталогу вакансий
        </button>
      </div>

      {applications.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="mb-2 text-sm font-semibold text-slate-900">Пока нет отправленных откликов</p>
          <p className="mb-5 text-xs text-slate-500">
            Выберите одну или несколько вакансий и отправьте заявку через список откликов.
          </p>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Перейти к вакансиям
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">№ / Дата</th>
                <th className="px-4 py-3">Кандидат</th>
                <th className="px-4 py-3">Вакансии</th>
                <th className="px-4 py-3">Промокод</th>
                <th className="px-4 py-3">Статус</th>
                {isAdmin && <th className="px-4 py-3">Внутренняя заметка</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app) => (
                <tr key={app.id} className="align-top transition-colors hover:bg-slate-50/60">
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold text-slate-900">{app.id}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{formatDateRu(app.createdAt)}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-slate-900">{app.candidateName}</div>
                    <div className="mt-0.5 font-mono text-xs text-slate-500">{app.candidatePhone}</div>
                    <div className="text-xs text-slate-500">{app.candidateCity}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <ul className="space-y-1 text-slate-700">
                      {app.vacancyTitles.map((title, idx) => (
                        <li key={idx}>{title}</li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {app.promoCode ? (
                      <div>
                        <div className="font-mono text-xs font-medium text-slate-900">
                          {app.promoCode}
                        </div>
                        <div className="font-mono text-xs text-emerald-700 tabular-nums">
                          +{formatRub(app.promoBonus)}
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className={`text-xs font-semibold ${STATUS_TEXT_CLASS[app.status]}`}>
                      {APPLICATION_STATUS_LABELS[app.status]}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="max-w-xs px-4 py-3.5 text-xs text-slate-600">
                      {app.internalNote ? app.internalNote : '—'}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
