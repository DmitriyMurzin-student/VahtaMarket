export type UserRole = 'guest' | 'candidate' | 'admin';

export type VacancySector = 'Стройка' | 'Логистика' | 'Производство' | 'Охрана';

export type VacancyStatus = 'active' | 'paused' | 'archived';

export type ApplicationStatus = 'pending' | 'interview' | 'approved' | 'rejected';

export interface AuthSession {
  token: string | null;
  role: UserRole;
  userName: string;
  firebaseUid?: string;
  needsRecruiterVerification?: boolean;
}

/** Raw record shape stored in localStorage (snake_case, mimicking DB/API storage). */
export interface VacancyRecord {
  id: string;
  title: string;
  sector: VacancySector;
  city: string;
  region: string;
  company_name: string;
  shift_rate: number;
  default_shifts: number;
  rotation_label: string;
  housing: boolean;
  meals: boolean;
  travel_compensation: boolean;
  promo_label: string | null;
  promo_bonus: number;
  description: string;
  requirements: string[];
  schedule: string;
  image_url: string;
  status: VacancyStatus;
  created_at: string;
  updated_at: string;
}

/** Presented DTO consumed by the frontend UI (camelCase). */
export interface VacancyDTO {
  id: string;
  title: string;
  sector: VacancySector;
  city: string;
  region: string;
  companyName: string;
  shiftRate: number;
  defaultShifts: number;
  rotationLabel: string;
  housing: boolean;
  meals: boolean;
  travelCompensation: boolean;
  promoLabel: string | null;
  promoBonus: number;
  description: string;
  requirements: string[];
  schedule: string;
  imageUrl: string;
  status: VacancyStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationRecord {
  id: string;
  candidate_name: string;
  candidate_phone: string;
  candidate_city: string;
  vacancy_ids: string[];
  vacancy_titles: string[];
  promo_code: string | null;
  promo_bonus: number;
  status: ApplicationStatus;
  internal_note: string;
  created_at: string;
  updated_at: string;
}

export interface ApplicationDTO {
  id: string;
  candidateName: string;
  candidatePhone: string;
  candidateCity: string;
  vacancyIds: string[];
  vacancyTitles: string[];
  promoCode: string | null;
  promoBonus: number;
  status: ApplicationStatus;
  internalNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVacancyInput {
  title: string;
  sector: VacancySector;
  city: string;
  region: string;
  companyName: string;
  shiftRate: number;
  defaultShifts: number;
  rotationLabel: string;
  housing: boolean;
  meals: boolean;
  travelCompensation: boolean;
  promoLabel?: string | null;
  promoBonus?: number;
  description: string;
  requirements: string[];
  schedule: string;
  imageUrl?: string;
  status?: VacancyStatus;
}

export interface UpdateVacancyInput {
  title?: string;
  sector?: VacancySector;
  city?: string;
  region?: string;
  companyName?: string;
  shiftRate?: number;
  defaultShifts?: number;
  rotationLabel?: string;
  housing?: boolean;
  meals?: boolean;
  travelCompensation?: boolean;
  promoLabel?: string | null;
  promoBonus?: number;
  description?: string;
  requirements?: string[];
  schedule?: string;
  status?: VacancyStatus;
}

export interface CreateApplicationInput {
  candidateName: string;
  candidatePhone: string;
  candidateCity: string;
  vacancyIds: string[];
  promoCode?: string;
}

export interface UpdateApplicationInput {
  status?: ApplicationStatus;
  internalNote?: string;
}

export interface PromoValidationResult {
  code: string;
  bonus: number;
  description: string;
}

export interface ApiSuccess<T> {
  ok: true;
  status: 200 | 201;
  data: T;
}

export interface ApiError {
  ok: false;
  status: 400 | 401 | 403 | 404 | 409;
  error: string;
  fieldErrors?: Record<string, string>;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export const SECTORS: VacancySector[] = ['Стройка', 'Логистика', 'Производство', 'Охрана'];

export const VACANCY_STATUS_LABELS: Record<VacancyStatus, string> = {
  active: 'Активна',
  paused: 'На паузе / В ожидании',
  archived: 'Архив',
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Новый / В ожидании',
  interview: 'Собеседование назначено',
  approved: 'Одобрен',
  rejected: 'Отказ',
};
