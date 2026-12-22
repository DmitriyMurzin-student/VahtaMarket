import { Pencil, Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  createVacancy,
  deleteVacancy,
  updateApplication,
  updateVacancy,
} from '../api/controller';
import {
  APPLICATION_STATUS_LABELS,
  SECTORS,
  VACANCY_STATUS_LABELS,
  type ApplicationDTO,
  type ApplicationStatus,
  type AuthSession,
  type VacancyDTO,
  type VacancySector,
  type VacancyStatus,
} from '../api/types';
import { formatDateRu, formatRub } from '../utils/format';

interface AdminPanelProps {
  session: AuthSession;
  onGoToCatalog: () => void;
  vacancies: VacancyDTO[];
  applications: ApplicationDTO[];
  onDataChanged: () => void;
}

type AdminTab = 'vacancies' | 'applications';

interface VacancyFormState {
  title: string;
  sector: VacancySector;
  city: string;
  region: string;
  companyName: string;
  shiftRate: string;
  defaultShifts: string;
  rotationLabel: string;
  schedule: string;
  housing: boolean;
  meals: boolean;
  travelCompensation: boolean;
  promoLabel: string;
  promoBonus: string;
  description: string;
  requirementsText: string;
  status: VacancyStatus;
}

const EMPTY_FORM: VacancyFormState = {
  title: '',
  sector: 'Стройка',
  city: '',
  region: '',
  companyName: '',
  shiftRate: '5000',
  defaultShifts: '30',
  rotationLabel: '30/15',
  schedule: 'Дневные смены 11 часов (6/1)',
  housing: true,
  meals: true,
  travelCompensation: true,
  promoLabel: '',
  promoBonus: '0',
  description: '',
  requirementsText: '',
  status: 'active',
};

function vacancyToForm(v: VacancyDTO): VacancyFormState {
  return {
    title: v.title,
    sector: v.sector,
    city: v.city,
    region: v.region,
    companyName: v.companyName,
    shiftRate: String(v.shiftRate),
    defaultShifts: String(v.defaultShifts),
    rotationLabel: v.rotationLabel,
    schedule: v.schedule,
    housing: v.housing,
    meals: v.meals,
    travelCompensation: v.travelCompensation,
    promoLabel: v.promoLabel ?? '',
    promoBonus: String(v.promoBonus),
    description: v.description,
    requirementsText: v.requirements.join('\n'),
    status: v.status,
  };
}

export function AdminPanel({
  session,
  onGoToCatalog,
  vacancies,
  applications,
  onDataChanged,
}: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('vacancies');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VacancyFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Track unsaved edits for recruiter internal notes
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  if (session.role !== 'admin') {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-amber-600" aria-hidden="true" />
          <h1 className="mb-2 text-2xl font-bold text-slate-900">
            403 Forbidden — Доступ ограничен
          </h1>
          <p className="mb-6 text-sm leading-relaxed text-slate-600">
            Кабинет рекрутера защищён модулем <span className="font-mono">guard.ts</span>. В роли
            «Гость / Кандидат» создавать, изменять или удалять вакансии и просматривать внутренние
            заметки запрещено.
          </p>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
          >
            Вернуться к каталогу
          </button>
        </div>
      </section>
    );
  }

  const showNotice = (message: string) => {
    setFeedback(message);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === message ? null : curr));
    }, 3000);
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (v: VacancyDTO) => {
    setEditingId(v.id);
    setForm(vacancyToForm(v));
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSubmitVacancy = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const payload = {
      title: form.title,
      sector: form.sector,
      city: form.city,
      region: form.region,
      companyName: form.companyName,
      shiftRate: Number(form.shiftRate),
      defaultShifts: Number(form.defaultShifts),
      rotationLabel: form.rotationLabel,
      schedule: form.schedule,
      housing: form.housing,
      meals: form.meals,
      travelCompensation: form.travelCompensation,
      promoLabel: form.promoLabel || null,
      promoBonus: Number(form.promoBonus) || 0,
      description: form.description,
      requirements: form.requirementsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      status: form.status,
    };

    const res = editingId
      ? updateVacancy(session, editingId, payload)
      : createVacancy(session, payload);

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    onDataChanged();
    setIsFormOpen(false);
    setEditingId(null);
    showNotice(editingId ? 'Вакансия обновлена' : 'Вакансия добавлена');
  };

  const handleQuickStatusChange = (id: string, status: VacancyStatus) => {
    const res = updateVacancy(session, id, { status });
    if (!res.ok) {
      showNotice(res.error);
      return;
    }
    onDataChanged();
    showNotice(`Статус изменён: «${VACANCY_STATUS_LABELS[status]}»`);
  };

  const handleDelete = (id: string) => {
    const res = deleteVacancy(session, id);
    if (!res.ok) {
      showNotice(res.error);
      return;
    }
    setConfirmDeleteId(null);
    onDataChanged();
    showNotice('Вакансия удалена');
  };

  const handleAppStatusChange = (id: string, status: ApplicationStatus) => {
    const res = updateApplication(session, id, { status });
    if (!res.ok) {
      showNotice(res.error);
      return;
    }
    onDataChanged();
    showNotice(`Статус отклика обновлён: «${APPLICATION_STATUS_LABELS[status]}»`);
  };

  const handleSaveNote = (id: string, currentNote: string) => {
    const value = noteDrafts[id] ?? currentNote;
    const res = updateApplication(session, id, { internalNote: value });
    if (!res.ok) {
      showNotice(res.error);
      return;
    }
    onDataChanged();
    showNotice('Внутренняя заметка сохранена');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Кабинет рекрутера
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Управление вакансиями и поступившими откликами. Сессия Firebase:{' '}
            <span className="font-mono text-xs text-slate-700">{session.userName}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          {feedback && (
            <span role="status" className="text-xs font-semibold text-emerald-700">
              {feedback}
            </span>
          )}
          {tab === 'vacancies' && (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Добавить вакансию</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex items-center gap-6 border-b border-slate-200" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'vacancies'}
          onClick={() => setTab('vacancies')}
          className={`whitespace-nowrap pb-3 text-sm font-semibold transition-colors ${
            tab === 'vacancies'
              ? 'border-b-2 border-blue-700 text-blue-700'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Вакансии ({vacancies.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'applications'}
          onClick={() => setTab('applications')}
          className={`whitespace-nowrap pb-3 text-sm font-semibold transition-colors ${
            tab === 'applications'
              ? 'border-b-2 border-blue-700 text-blue-700'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Отклики ({applications.length})
        </button>
      </div>

      {/* Add / Edit Vacancy Form Panel */}
      {isFormOpen && tab === 'vacancies' && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'Редактирование вакансии' : 'Новая вакансия'}
            </h2>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              aria-label="Закрыть форму вакансии"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSubmitVacancy} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" noValidate>
            <div className="sm:col-span-2">
              <label htmlFor="vac-title" className="mb-1 block text-xs font-medium text-slate-700">
                Название вакансии
              </label>
              <input
                id="vac-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Например, Монтажник технологических трубопроводов"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="vac-sector" className="mb-1 block text-xs font-medium text-slate-700">
                Сфера
              </label>
              <select
                id="vac-sector"
                value={form.sector}
                onChange={(e) => setForm({ ...form, sector: e.target.value as VacancySector })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="vac-city" className="mb-1 block text-xs font-medium text-slate-700">
                Город
              </label>
              <input
                id="vac-city"
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Тобольск"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="vac-region" className="mb-1 block text-xs font-medium text-slate-700">
                Регион
              </label>
              <input
                id="vac-region"
                type="text"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                placeholder="Тюменская область"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="vac-company" className="mb-1 block text-xs font-medium text-slate-700">
                Работодатель
              </label>
              <input
                id="vac-company"
                type="text"
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="СибМонтаж Строй"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="vac-rate" className="mb-1 block text-xs font-medium text-slate-700">
                Ставка за смену (₽)
              </label>
              <input
                id="vac-rate"
                type="number"
                value={form.shiftRate}
                onChange={(e) => setForm({ ...form, shiftRate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="vac-shifts" className="mb-1 block text-xs font-medium text-slate-700">
                Смен по умолчанию
              </label>
              <input
                id="vac-shifts"
                type="number"
                value={form.defaultShifts}
                onChange={(e) => setForm({ ...form, defaultShifts: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="vac-rotation" className="mb-1 block text-xs font-medium text-slate-700">
                Длительность вахты
              </label>
              <input
                id="vac-rotation"
                type="text"
                value={form.rotationLabel}
                onChange={(e) => setForm({ ...form, rotationLabel: e.target.value })}
                placeholder="45/15"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="vac-status" className="mb-1 block text-xs font-medium text-slate-700">
                Статус
              </label>
              <select
                id="vac-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as VacancyStatus })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="active">{VACANCY_STATUS_LABELS.active}</option>
                <option value="paused">{VACANCY_STATUS_LABELS.paused}</option>
                <option value="archived">{VACANCY_STATUS_LABELS.archived}</option>
              </select>
            </div>

            <div>
              <label htmlFor="vac-promo-label" className="mb-1 block text-xs font-medium text-slate-700">
                Текст акции (необязательно)
              </label>
              <input
                id="vac-promo-label"
                type="text"
                value={form.promoLabel}
                onChange={(e) => setForm({ ...form, promoLabel: e.target.value })}
                placeholder="Бонус +10 000 ₽ за друга"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="vac-promo-bonus" className="mb-1 block text-xs font-medium text-slate-700">
                Сумма бонуса (₽)
              </label>
              <input
                id="vac-promo-bonus"
                type="number"
                value={form.promoBonus}
                onChange={(e) => setForm({ ...form, promoBonus: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <div className="flex flex-wrap items-center gap-5 py-1 text-sm text-slate-700">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.housing}
                    onChange={(e) => setForm({ ...form, housing: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 accent-blue-700"
                  />
                  <span>Проживание</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.meals}
                    onChange={(e) => setForm({ ...form, meals: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 accent-blue-700"
                  />
                  <span>Питание</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.travelCompensation}
                    onChange={(e) => setForm({ ...form, travelCompensation: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 accent-blue-700"
                  />
                  <span>Проезд</span>
                </label>
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="vac-desc" className="mb-1 block text-xs font-medium text-slate-700">
                Описание
              </label>
              <textarea
                id="vac-desc"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Подробные условия работы, проживание и питание..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="vac-schedule" className="mb-1 block text-xs font-medium text-slate-700">
                График работы
              </label>
              <input
                id="vac-schedule"
                value={form.schedule}
                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="vac-requirements" className="mb-1 block text-xs font-medium text-slate-700">
                Требования, по одному на строку
              </label>
              <textarea
                id="vac-requirements"
                rows={3}
                value={form.requirementsText}
                onChange={(e) => setForm({ ...form, requirementsText: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="sm:col-span-2 lg:col-span-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 sm:col-span-2 lg:col-span-3">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {editingId ? 'Сохранить изменения' : 'Создать вакансию'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Vacancies Table */}
      {tab === 'vacancies' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Вакансия</th>
                <th className="px-4 py-3">Город / Сфера</th>
                <th className="px-4 py-3 text-right">Ставка за смену</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vacancies.map((v) => (
                <tr key={v.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{v.title}</div>
                    <div className="text-xs text-slate-500">
                      {v.companyName} · Вахта {v.rotationLabel}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600">
                    <div>{v.city}</div>
                    <div className="text-slate-400">{v.sector}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatRub(v.shiftRate)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <select
                      aria-label={`Статус вакансии «${v.title}»`}
                      value={v.status}
                      onChange={(e) => handleQuickStatusChange(v.id, e.target.value as VacancyStatus)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                    >
                      <option value="active">{VACANCY_STATUS_LABELS.active}</option>
                      <option value="paused">{VACANCY_STATUS_LABELS.paused}</option>
                      <option value="archived">{VACANCY_STATUS_LABELS.archived}</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditForm(v)}
                        aria-label={`Редактировать вакансию «${v.title}»`}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      {confirmDeleteId === v.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(v.id)}
                            className="rounded-md bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            Удалить
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
                          >
                            Нет
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(v.id)}
                          aria-label={`Удалить вакансию «${v.title}»`}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Applications Table */}
      {tab === 'applications' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">№ / Дата</th>
                <th className="px-4 py-3">Кандидат</th>
                <th className="px-4 py-3">Выбранные вакансии</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3">Внутренняя заметка рекрутера</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app) => {
                const draft = noteDrafts[app.id] ?? app.internalNote ?? '';
                return (
                  <tr key={app.id} className="align-top transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-slate-900">{app.id}</div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {formatDateRu(app.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{app.candidateName}</div>
                      <div className="mt-0.5 font-mono text-xs text-slate-600">
                        {app.candidatePhone}
                      </div>
                      <div className="text-xs text-slate-500">{app.candidateCity}</div>
                      {app.promoCode && (
                        <div className="mt-1 font-mono text-[11px] font-medium text-emerald-700">
                          {app.promoCode} (+{formatRub(app.promoBonus)})
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <ul className="space-y-1 text-xs text-slate-700">
                        {app.vacancyTitles.map((title, idx) => (
                          <li key={idx}>{title}</li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <select
                        aria-label={`Статус отклика ${app.id}`}
                        value={app.status}
                        onChange={(e) =>
                          handleAppStatusChange(app.id, e.target.value as ApplicationStatus)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                      >
                        <option value="pending">{APPLICATION_STATUS_LABELS.pending}</option>
                        <option value="interview">{APPLICATION_STATUS_LABELS.interview}</option>
                        <option value="approved">{APPLICATION_STATUS_LABELS.approved}</option>
                        <option value="rejected">{APPLICATION_STATUS_LABELS.rejected}</option>
                      </select>
                    </td>
                    <td className="min-w-[260px] px-4 py-3.5">
                      <div className="flex flex-col gap-1.5">
                        <textarea
                          rows={2}
                          aria-label={`Внутренняя заметка для отклика ${app.id}`}
                          value={draft}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))
                          }
                          placeholder="Скрытая заметка (видит только рекрутер)"
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveNote(app.id, app.internalNote ?? '')}
                          className="self-start rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
                        >
                          Сохранить заметку
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
