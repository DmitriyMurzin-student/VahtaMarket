import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVacancy,
  deleteVacancy,
  listApplications,
  listVacancies,
  submitApplication,
  updateApplication,
  updateVacancy,
  validatePromoCode,
} from './controller';
import { createSimulatedToken } from './guard';
import { calculateShiftEarnings } from './handler';
import { resetStore } from './store';
import type { AuthSession } from './types';

const adminSession: AuthSession = {
  token: createSimulatedToken('admin'),
  role: 'admin',
  userName: 'Админ',
};

const candidateSession: AuthSession = {
  token: createSimulatedToken('candidate'),
  role: 'candidate',
  userName: 'Кандидат',
};

const guestNoToken: AuthSession = {
  token: null,
  role: 'guest',
  userName: 'Гость',
};

test('seed store provides 6 realistic vacancies and 2 applications', () => {
  resetStore();
  const vacRes = listVacancies({}, candidateSession);
  assert.equal(vacRes.ok, true);
  if (vacRes.ok) {
    assert.equal(vacRes.data.length, 6);
    assert.ok(vacRes.data[0].imageUrl.startsWith('/src/assets/images/'));
  }

  const appRes = listApplications(adminSession);
  assert.equal(appRes.ok, true);
  if (appRes.ok) {
    assert.equal(appRes.data.length, 2);
  }
});

test('guard returns 401 without token and 403 for candidate attempting admin mutations', () => {
  resetStore();
  const unauthCreate = createVacancy(guestNoToken, {
    title: 'Тестовая вакансия',
    sector: 'Стройка',
    city: 'Пермь',
    region: 'Пермский край',
    companyName: 'Тест',
    shiftRate: 4000,
    defaultShifts: 30,
    rotationLabel: '30/15',
    housing: true,
    meals: true,
    travelCompensation: false,
    description: 'Описание',
    requirements: [],
    schedule: '6/1',
  });
  assert.equal(unauthCreate.ok, false);
  if (!unauthCreate.ok) {
    assert.equal(unauthCreate.status, 401);
  }

  const forbiddenCreate = createVacancy(candidateSession, {
    title: 'Попытка без прав',
    sector: 'Логистика',
    city: 'Казань',
    region: 'Татарстан',
    companyName: 'Тест',
    shiftRate: 4500,
    defaultShifts: 30,
    rotationLabel: '30/15',
    housing: true,
    meals: false,
    travelCompensation: false,
    description: 'Описание',
    requirements: [],
    schedule: '6/1',
  });
  assert.equal(forbiddenCreate.ok, false);
  if (!forbiddenCreate.ok) {
    assert.equal(forbiddenCreate.status, 403);
  }

  const forbiddenDelete = deleteVacancy(candidateSession, 'vac-1');
  assert.equal(forbiddenDelete.ok, false);
  if (!forbiddenDelete.ok) {
    assert.equal(forbiddenDelete.status, 403);
  }

  const forbiddenStatus = updateApplication(candidateSession, 'app-101', { status: 'approved' });
  assert.equal(forbiddenStatus.ok, false);
  if (!forbiddenStatus.ok) {
    assert.equal(forbiddenStatus.status, 403);
  }
});

test('handler validates empty title and negative/zero shift rate', () => {
  resetStore();
  const emptyTitle = createVacancy(adminSession, {
    title: '   ',
    sector: 'Производство',
    city: 'Тула',
    region: 'Тульская область',
    companyName: 'Завод',
    shiftRate: 5000,
    defaultShifts: 30,
    rotationLabel: '30/15',
    housing: true,
    meals: true,
    travelCompensation: true,
    description: 'Описание',
    requirements: [],
    schedule: '6/1',
  });
  assert.equal(emptyTitle.ok, false);
  if (!emptyTitle.ok) {
    assert.equal(emptyTitle.status, 400);
  }

  const negativeRate = createVacancy(adminSession, {
    title: 'Оператор линии',
    sector: 'Производство',
    city: 'Тула',
    region: 'Тульская область',
    companyName: 'Завод',
    shiftRate: -1500,
    defaultShifts: 30,
    rotationLabel: '30/15',
    housing: true,
    meals: true,
    travelCompensation: true,
    description: 'Описание',
    requirements: [],
    schedule: '6/1',
  });
  assert.equal(negativeRate.ok, false);
  if (!negativeRate.ok) {
    assert.equal(negativeRate.status, 400);
  }
});

test('promo code validation handles EXPIRED and BONUS5000 properly', () => {
  const expired = validatePromoCode('EXPIRED');
  assert.equal(expired.ok, false);
  if (!expired.ok) {
    assert.equal(expired.status, 400);
    assert.equal(expired.error, 'Промокод истёк');
  }

  const valid = validatePromoCode('bonus5000');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.bonus, 5000);
    assert.equal(valid.data.code, 'BONUS5000');
  }
});

test('submitApplication validates phone, prevents duplicates, and succeeds for new application', () => {
  resetStore();

  const badPhone = submitApplication(candidateSession, {
    candidateName: 'Иван Петров',
    candidatePhone: '12345',
    candidateCity: 'Самара',
    vacancyIds: ['vac-3'],
  });
  assert.equal(badPhone.ok, false);
  if (!badPhone.ok) {
    assert.equal(badPhone.status, 400);
  }

  const success = submitApplication(candidateSession, {
    candidateName: 'Иван Петров',
    candidatePhone: '+7 (999) 123-45-67',
    candidateCity: 'Самара',
    vacancyIds: ['vac-4'],
    promoCode: 'BONUS5000',
  });
  assert.equal(success.ok, true);
  if (success.ok) {
    assert.equal(success.status, 201);
    assert.equal(success.data.promoBonus, 5000);
    assert.equal(success.data.internalNote, undefined);
  }

  const duplicate = submitApplication(candidateSession, {
    candidateName: 'Иван Петров',
    candidatePhone: '89991234567',
    candidateCity: 'Самара',
    vacancyIds: ['vac-4'],
  });
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) {
    assert.equal(duplicate.status, 409);
  }
});

test('presenter strips internalNote for candidate and exposes it to admin', () => {
  resetStore();
  const candidateApps = listApplications(candidateSession, ['app-101']);
  assert.equal(candidateApps.ok, true);
  if (candidateApps.ok) {
    assert.equal('internalNote' in candidateApps.data[0], false);
    assert.equal(candidateApps.data[0].internalNote, undefined);
  }

  const noOwnApps = listApplications(candidateSession);
  assert.ok(noOwnApps.ok && noOwnApps.data.length === 0);

  const adminApps = listApplications(adminSession);
  assert.equal(adminApps.ok, true);
  if (adminApps.ok) {
    assert.equal(typeof adminApps.data[0].internalNote, 'string');
    assert.ok((adminApps.data[0].internalNote ?? '').length > 0);
  }
});

test('admin CRUD flow updates status and filters non-active vacancies from storefront', () => {
  resetStore();
  const created = createVacancy(adminSession, {
    title: 'Монтажник стальных конструкций',
    sector: 'Стройка',
    city: 'Тобольск',
    region: 'Тюменская область',
    companyName: 'СибМонтаж',
    shiftRate: 6100,
    defaultShifts: 45,
    rotationLabel: '45/15',
    housing: true,
    meals: true,
    travelCompensation: true,
    description: 'Сборка металлоконструкций.',
    requirements: ['Опыт от 1 года'],
    schedule: '6/1',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const updated = updateVacancy(adminSession, created.data.id, {
    shiftRate: 6400,
    status: 'paused',
  });
  assert.equal(updated.ok, true);
  if (updated.ok) {
    assert.equal(updated.data.shiftRate, 6400);
    assert.equal(updated.data.status, 'paused');
  }

  const publicList = listVacancies({}, candidateSession);
  assert.equal(publicList.ok, true);
  if (publicList.ok) {
    assert.equal(
      publicList.data.some((v) => v.id === created.data.id),
      false
    );
  }

  const adminList = listVacancies({ includeNonActive: true }, adminSession);
  assert.equal(adminList.ok, true);
  if (adminList.ok) {
    assert.equal(
      adminList.data.some((v) => v.id === created.data.id),
      true
    );
  }

  const deleted = deleteVacancy(adminSession, created.data.id);
  assert.equal(deleted.ok, true);
});

test('calculateShiftEarnings calculates total accurately with bonuses', () => {
  const result = calculateShiftEarnings(5000, 30, 10000, 5000);
  assert.deepEqual(result, {
    basePay: 150000,
    bonusTotal: 15000,
    totalPay: 165000,
  });
});
