import {
  loadApplications,
  loadVacancies,
  saveApplications,
  saveVacancies,
} from './store';
import {
  SECTORS,
  type ApiError,
  type ApiResponse,
  type ApplicationRecord,
  type ApplicationStatus,
  type CreateApplicationInput,
  type CreateVacancyInput,
  type PromoValidationResult,
  type UpdateApplicationInput,
  type UpdateVacancyInput,
  type VacancyRecord,
  type VacancySector,
  type VacancyStatus,
} from './types';

interface PromoDefinition {
  bonus: number;
  expired: boolean;
  description: string;
}

const PROMO_CODES: Record<string, PromoDefinition> = {
  BONUS5000: {
    bonus: 5000,
    expired: false,
    description: 'Дополнительный бонус +5 000 ₽ к первой вахте',
  },
  WELCOME3000: {
    bonus: 3000,
    expired: false,
    description: 'Приветственный бонус +3 000 ₽',
  },
  EXPIRED: {
    bonus: 0,
    expired: true,
    description: 'Срок действия акции завершился',
  },
};

const VALID_VACANCY_STATUSES: VacancyStatus[] = ['active', 'paused', 'archived'];
const VALID_APPLICATION_STATUSES: ApplicationStatus[] = [
  'pending',
  'interview',
  'approved',
  'rejected',
];

const DEFAULT_SECTOR_IMAGES: Record<VacancySector, string> = {
  Стройка: '/src/assets/images/vacancy_construction_monolith_1797864617922.jpg',
  Логистика: '/src/assets/images/vacancy_logistics_warehouse_1797864618565.jpg',
  Производство: '/src/assets/images/vacancy_production_operator_1797864619275.jpg',
  Охрана: '/src/assets/images/vacancy_security_officer_1797864619932.jpg',
};

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) {
    return `7${digits.slice(1)}`;
  }
  return digits;
}

export function isValidPhone(phone: string): boolean {
  const digits = normalizePhone(phone);
  return digits.length >= 10 && digits.length <= 15;
}

export function calculateShiftEarnings(
  shiftRate: number,
  shiftsCount: number,
  promoBonus: number,
  extraPromoBonus = 0
): { basePay: number; bonusTotal: number; totalPay: number } {
  const safeRate = Number.isFinite(shiftRate) && shiftRate > 0 ? shiftRate : 0;
  const safeShifts = Number.isFinite(shiftsCount) && shiftsCount > 0 ? Math.round(shiftsCount) : 0;
  const safeBonus = Number.isFinite(promoBonus) && promoBonus > 0 ? promoBonus : 0;
  const safeExtra = Number.isFinite(extraPromoBonus) && extraPromoBonus > 0 ? extraPromoBonus : 0;
  const basePay = safeRate * safeShifts;
  const bonusTotal = safeBonus + safeExtra;
  return {
    basePay,
    bonusTotal,
    totalPay: basePay + bonusTotal,
  };
}

export function handleValidatePromo(rawCode: string): ApiResponse<PromoValidationResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return {
      ok: false,
      status: 400,
      error: 'Введите промокод.',
    };
  }

  const found = PROMO_CODES[code];
  if (!found) {
    return {
      ok: false,
      status: 400,
      error: 'Промокод не найден. Попробуйте BONUS5000.',
    };
  }

  if (found.expired) {
    return {
      ok: false,
      status: 400,
      error: 'Промокод истёк',
    };
  }

  return {
    ok: true,
    status: 200,
    data: {
      code,
      bonus: found.bonus,
      description: found.description,
    },
  };
}

export interface VacancyListQuery {
  search?: string;
  sector?: VacancySector | 'Все';
  includeNonActive?: boolean;
}

export function handleListVacancies(query: VacancyListQuery = {}): ApiResponse<VacancyRecord[]> {
  let records = loadVacancies();

  if (!query.includeNonActive) {
    records = records.filter((v) => v.status === 'active');
  }

  if (query.sector && query.sector !== 'Все') {
    records = records.filter((v) => v.sector === query.sector);
  }

  const search = query.search?.trim().toLowerCase();
  if (search) {
    records = records.filter(
      (v) =>
        v.title.toLowerCase().includes(search) ||
        v.city.toLowerCase().includes(search) ||
        v.region.toLowerCase().includes(search) ||
        v.company_name.toLowerCase().includes(search)
    );
  }

  return { ok: true, status: 200, data: records };
}

export function handleCreateVacancy(input: CreateVacancyInput): ApiResponse<VacancyRecord> {
  const fieldErrors: Record<string, string> = {};

  const title = (input.title ?? '').trim();
  if (!title) {
    fieldErrors.title = 'Название вакансии не может быть пустым.';
  }

  const city = (input.city ?? '').trim();
  if (!city) {
    fieldErrors.city = 'Укажите город объекта.';
  }

  const shiftRate = Number(input.shiftRate);
  if (!Number.isFinite(shiftRate) || shiftRate <= 0) {
    fieldErrors.shiftRate = 'Ставка за смену должна быть положительным числом больше 0.';
  }

  if (!SECTORS.includes(input.sector)) {
    fieldErrors.sector = 'Выберите корректную сферу работы.';
  }

  const defaultShifts = Number(input.defaultShifts);
  if (!Number.isInteger(defaultShifts) || defaultShifts <= 0) {
    fieldErrors.defaultShifts = 'Количество смен должно быть больше 0.';
  }

  const status: VacancyStatus = input.status ?? 'active';
  if (!VALID_VACANCY_STATUSES.includes(status)) {
    fieldErrors.status = 'Недопустимый статус вакансии.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMessage = Object.values(fieldErrors)[0];
    return {
      ok: false,
      status: 400,
      error: firstMessage,
      fieldErrors,
    };
  }

  const now = new Date().toISOString();
  const records = loadVacancies();
  const record: VacancyRecord = {
    id: `vac-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    sector: input.sector,
    city,
    region: (input.region ?? '').trim() || city,
    company_name: (input.companyName ?? '').trim() || 'ВахтаМаркет Партнёр',
    shift_rate: Math.round(shiftRate),
    default_shifts: Math.round(defaultShifts),
    rotation_label: (input.rotationLabel ?? '').trim() || `${Math.round(defaultShifts)}/15`,
    housing: Boolean(input.housing),
    meals: Boolean(input.meals),
    travel_compensation: Boolean(input.travelCompensation),
    promo_label: input.promoLabel?.trim() || null,
    promo_bonus: Number.isFinite(Number(input.promoBonus)) && Number(input.promoBonus) > 0
      ? Math.round(Number(input.promoBonus))
      : 0,
    description:
      (input.description ?? '').trim() ||
      'Условия работы уточняются при звонке с рекрутером. Официальное оформление.',
    requirements:
      Array.isArray(input.requirements) && input.requirements.length > 0
        ? input.requirements.map((r) => r.trim()).filter(Boolean)
        : ['Готовность к вахтовому графику', 'Пакет документов для оформления'],
    schedule: (input.schedule ?? '').trim() || 'Смены по 11 часов, график 6/1',
    image_url: input.imageUrl?.trim() || DEFAULT_SECTOR_IMAGES[input.sector],
    status,
    created_at: now,
    updated_at: now,
  };

  saveVacancies([record, ...records]);
  return { ok: true, status: 201, data: record };
}

export function handleUpdateVacancy(
  id: string,
  input: UpdateVacancyInput
): ApiResponse<VacancyRecord> {
  const records = loadVacancies();
  const index = records.findIndex((r) => r.id === id);
  if (index === -1) {
    return {
      ok: false,
      status: 404,
      error: 'Вакансия не найдена.',
    };
  }

  const current = records[index];
  const fieldErrors: Record<string, string> = {};

  if (input.title !== undefined && !input.title.trim()) {
    fieldErrors.title = 'Название вакансии не может быть пустым.';
  }

  if (input.shiftRate !== undefined) {
    const rate = Number(input.shiftRate);
    if (!Number.isFinite(rate) || rate <= 0) {
      fieldErrors.shiftRate = 'Ставка за смену должна быть положительным числом больше 0.';
    }
  }

  if (input.defaultShifts !== undefined && (!Number.isInteger(input.defaultShifts) || input.defaultShifts <= 0)) {
    fieldErrors.defaultShifts = 'Количество смен должно быть целым числом больше 0.';
  }

  if (input.sector !== undefined && !SECTORS.includes(input.sector)) {
    fieldErrors.sector = 'Выберите корректную сферу работы.';
  }

  if (input.status !== undefined && !VALID_VACANCY_STATUSES.includes(input.status)) {
    fieldErrors.status = 'Недопустимый статус вакансии.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      status: 400,
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    };
  }

  const updated: VacancyRecord = {
    ...current,
    title: input.title !== undefined ? input.title.trim() : current.title,
    sector: input.sector !== undefined ? input.sector : current.sector,
    city: input.city !== undefined ? input.city.trim() || current.city : current.city,
    region: input.region !== undefined ? input.region.trim() || current.region : current.region,
    company_name:
      input.companyName !== undefined
        ? input.companyName.trim() || current.company_name
        : current.company_name,
    shift_rate:
      input.shiftRate !== undefined ? Math.round(Number(input.shiftRate)) : current.shift_rate,
    default_shifts:
      input.defaultShifts !== undefined && Number(input.defaultShifts) > 0
        ? Math.round(Number(input.defaultShifts))
        : current.default_shifts,
    rotation_label:
      input.rotationLabel !== undefined
        ? input.rotationLabel.trim() || current.rotation_label
        : current.rotation_label,
    housing: input.housing !== undefined ? Boolean(input.housing) : current.housing,
    meals: input.meals !== undefined ? Boolean(input.meals) : current.meals,
    travel_compensation:
      input.travelCompensation !== undefined
        ? Boolean(input.travelCompensation)
        : current.travel_compensation,
    promo_label:
      input.promoLabel !== undefined ? input.promoLabel?.trim() || null : current.promo_label,
    promo_bonus:
      input.promoBonus !== undefined
        ? Math.max(0, Math.round(Number(input.promoBonus) || 0))
        : current.promo_bonus,
    description:
      input.description !== undefined
        ? input.description.trim() || current.description
        : current.description,
    requirements:
      input.requirements !== undefined
        ? input.requirements.map((r) => r.trim()).filter(Boolean)
        : current.requirements,
    schedule:
      input.schedule !== undefined ? input.schedule.trim() || current.schedule : current.schedule,
    status: input.status !== undefined ? input.status : current.status,
    updated_at: new Date().toISOString(),
  };

  records[index] = updated;
  saveVacancies(records);
  return { ok: true, status: 200, data: updated };
}

export function handleDeleteVacancy(id: string): ApiResponse<{ id: string }> {
  const records = loadVacancies();
  const next = records.filter((r) => r.id !== id);
  if (next.length === records.length) {
    return { ok: false, status: 404, error: 'Вакансия не найдена.' };
  }
  saveVacancies(next);
  return { ok: true, status: 200, data: { id } };
}

export function handleListApplications(): ApiResponse<ApplicationRecord[]> {
  return { ok: true, status: 200, data: loadApplications() };
}

export function handleCreateApplication(
  input: CreateApplicationInput
): ApiResponse<ApplicationRecord> {
  const fieldErrors: Record<string, string> = {};

  const candidateName = (input.candidateName ?? '').trim();
  if (candidateName.length < 2) {
    fieldErrors.candidateName = 'Укажите ваше имя (минимум 2 символа).';
  }

  const candidatePhone = (input.candidatePhone ?? '').trim();
  if (!isValidPhone(candidatePhone)) {
    fieldErrors.candidatePhone = 'Введите корректный номер телефона (минимум 10 цифр).';
  }

  const candidateCity = (input.candidateCity ?? '').trim();
  if (candidateCity.length < 2) {
    fieldErrors.candidateCity = 'Укажите город проживания.';
  }

  const uniqueIds = Array.from(new Set(input.vacancyIds ?? []));
  if (uniqueIds.length === 0) {
    fieldErrors.vacancyIds = 'Добавьте хотя бы одну вакансию к отклику.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      status: 400,
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    };
  }

  let promoCode: string | null = null;
  let promoBonus = 0;
  if (input.promoCode && input.promoCode.trim()) {
    const promoResult = handleValidatePromo(input.promoCode);
    if (!promoResult.ok) {
      return {
        ok: false,
        status: 400,
        error: promoResult.error,
        fieldErrors: { promoCode: promoResult.error },
      };
    }
    promoCode = promoResult.data.code;
    promoBonus = promoResult.data.bonus;
  }

  const allVacancies = loadVacancies();
  const matchedVacancies = uniqueIds
    .map((id) => allVacancies.find((v) => v.id === id))
    .filter((v): v is VacancyRecord => Boolean(v));

  if (matchedVacancies.length !== uniqueIds.length || matchedVacancies.some((v) => v.status !== 'active')) {
    return {
      ok: false,
      status: 404,
      error: 'Одна или несколько выбранных вакансий недоступны.',
    };
  }

  // Prevent duplicate applications for the same vacancy and phone number
  const existingApps = loadApplications();
  const normalized = normalizePhone(candidatePhone);
  const duplicates: string[] = [];
  for (const app of existingApps) {
    if (normalizePhone(app.candidate_phone) === normalized) {
      for (const vacancy of matchedVacancies) {
        if (app.vacancy_ids.includes(vacancy.id)) {
          duplicates.push(vacancy.title);
        }
      }
    }
  }

  if (duplicates.length > 0) {
    const uniqueDupNames = Array.from(new Set(duplicates));
    const errorMsg: ApiError = {
      ok: false,
      status: 409,
      error: `Вы уже откликались на вакансию: ${uniqueDupNames.join(', ')}. Повторный отклик невозможен.`,
    };
    return errorMsg;
  }

  const now = new Date().toISOString();
  const newApp: ApplicationRecord = {
    id: `app-${Math.floor(200 + Math.random() * 799)}-${Date.now().toString(36).slice(-3)}`,
    candidate_name: candidateName,
    candidate_phone: candidatePhone,
    candidate_city: candidateCity,
    vacancy_ids: matchedVacancies.map((v) => v.id),
    vacancy_titles: matchedVacancies.map((v) => v.title),
    promo_code: promoCode,
    promo_bonus: promoBonus,
    status: 'pending',
    internal_note: '',
    created_at: now,
    updated_at: now,
  };

  saveApplications([newApp, ...existingApps]);
  return { ok: true, status: 201, data: newApp };
}

export function handleUpdateApplication(
  id: string,
  input: UpdateApplicationInput
): ApiResponse<ApplicationRecord> {
  const apps = loadApplications();
  const index = apps.findIndex((a) => a.id === id);
  if (index === -1) {
    return { ok: false, status: 404, error: 'Отклик не найден.' };
  }

  if (input.status !== undefined && !VALID_APPLICATION_STATUSES.includes(input.status)) {
    return { ok: false, status: 400, error: 'Недопустимый статус отклика.' };
  }

  const updated: ApplicationRecord = {
    ...apps[index],
    status: input.status !== undefined ? input.status : apps[index].status,
    internal_note:
      input.internalNote !== undefined ? input.internalNote.trim() : apps[index].internal_note,
    updated_at: new Date().toISOString(),
  };

  apps[index] = updated;
  saveApplications(apps);
  return { ok: true, status: 200, data: updated };
}
