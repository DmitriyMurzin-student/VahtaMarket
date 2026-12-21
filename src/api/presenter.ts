import type { ApplicationDTO, ApplicationRecord, UserRole, VacancyDTO, VacancyRecord } from './types';

/**
 * Presenter transforms raw snake_case storage records into camelCase UI DTOs
 * and enforces field-level privacy (strips internalNote for non-admin viewers).
 */
export function presentVacancy(record: VacancyRecord): VacancyDTO {
  return {
    id: record.id,
    title: record.title,
    sector: record.sector,
    city: record.city,
    region: record.region,
    companyName: record.company_name,
    shiftRate: record.shift_rate,
    defaultShifts: record.default_shifts,
    rotationLabel: record.rotation_label,
    housing: record.housing,
    meals: record.meals,
    travelCompensation: record.travel_compensation,
    promoLabel: record.promo_label,
    promoBonus: record.promo_bonus,
    description: record.description,
    requirements: [...record.requirements],
    schedule: record.schedule,
    imageUrl: record.image_url,
    status: record.status,
    createdAt: record.created_at,
    updatedAt: record.updated_at,
  };
}

export function presentVacancies(records: VacancyRecord[]): VacancyDTO[] {
  return records.map(presentVacancy);
}

export function presentApplication(
  record: ApplicationRecord,
  viewerRole: UserRole
): ApplicationDTO {
  const base: ApplicationDTO = {
    id: record.id,
    candidateName: record.candidate_name,
    candidatePhone: record.candidate_phone,
    candidateCity: record.candidate_city,
    vacancyIds: [...record.vacancy_ids],
    vacancyTitles: [...record.vacancy_titles],
    promoCode: record.promo_code,
    promoBonus: record.promo_bonus,
    status: record.status,
    createdAt: record.created_at,
    updatedAt: record.updated_at,
  };

  // Recruiter internal notes are strictly stripped for candidates and guests.
  if (viewerRole === 'admin') {
    base.internalNote = record.internal_note;
  }

  return base;
}

export function presentApplications(
  records: ApplicationRecord[],
  viewerRole: UserRole
): ApplicationDTO[] {
  return records.map((record) => presentApplication(record, viewerRole));
}
