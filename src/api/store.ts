import type { ApplicationRecord, VacancyRecord } from './types';

const VACANCIES_KEY = 'vahtamarket_vacancies_v1';
const APPLICATIONS_KEY = 'vahtamarket_applications_v1';

const memoryStorage = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Fallback to in-memory storage in restricted environments
  }
  return memoryStorage.get(key) ?? null;
}

function writeRaw(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
      return;
    }
  } catch {
    // Fallback to in-memory storage in restricted environments
  }
  memoryStorage.set(key, value);
}

export function createSeedVacancies(): VacancyRecord[] {
  const now = new Date('2026-12-10T09:00:00.000Z').toISOString();
  return [
    {
      id: 'vac-1',
      title: 'Монолитчик-арматурщик',
      sector: 'Стройка',
      city: 'Новый Уренгой',
      region: 'ЯНАО',
      company_name: 'СеверМонолит Строй',
      shift_rate: 5600,
      default_shifts: 45,
      rotation_label: '45/15',
      housing: true,
      meals: true,
      travel_compensation: true,
      promo_label: 'Бонус +10 000 ₽ за друга',
      promo_bonus: 10000,
      description:
        'Работа на современном объекте промышленного строительства в составе слаженной бригады. Вязка арматуры, монтаж щитовой опалубки, приёмка бетонной смеси. Тёплое модульное общежитие рядом с площадкой и трёхразовое питание в столовой.',
      requirements: [
        'Опыт монолитных работ от 1 года',
        'Умение читать простые чертежи армирования',
        'Готовность к вахтовому графику 45/15',
      ],
      schedule: 'Дневные смены 11 часов (6/1), обед 1 час',
      image_url: '/src/assets/images/vacancy_construction_monolith_1797864617922.jpg',
      status: 'active',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'vac-2',
      title: 'Электрогазосварщик НАКС',
      sector: 'Стройка',
      city: 'Мурманск',
      region: 'Мурманская область',
      company_name: 'АрктикСварМонтаж',
      shift_rate: 6800,
      default_shifts: 60,
      rotation_label: '60/30',
      housing: true,
      meals: true,
      travel_compensation: true,
      promo_label: 'Подъёмные +15 000 ₽',
      promo_bonus: 15000,
      description:
        'Сварка металлоконструкций и технологических трубопроводов в отапливаемом цехе. Предоставляется современное сварочное оборудование, комплект зимней и летней спецодежды, компенсация авиа- и ж/д билетов в обе стороны.',
      requirements: [
        'Действующее удостоверение НАКС (СК или ОХНВП)',
        'Разряд не ниже 4-го',
        'Знание технологии ручной дуговой и полуавтоматической сварки',
      ],
      schedule: 'Смены по 10–11 часов, 6/1',
      image_url: '/src/assets/images/vacancy_construction_welder_1797864618784.jpg',
      status: 'active',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'vac-3',
      title: 'Комплектовщик на автоматизированный склад',
      sector: 'Логистика',
      city: 'Подольск',
      region: 'Московская область',
      company_name: 'РусЛогистик Центр',
      shift_rate: 4300,
      default_shifts: 30,
      rotation_label: '30/15',
      housing: true,
      meals: true,
      travel_compensation: false,
      promo_label: 'Бонус +5 000 ₽ за старт',
      promo_bonus: 5000,
      description:
        'Сборка заказов с терминалом сбора данных (ТСД) на тёплом распределительном складе класса А. Проживание в комфортном хостеле по 4 человека в комнате, корпоративный автобус от общежития до склада, бесплатные горячие обеды.',
      requirements: [
        'Внимательность и аккуратность при работе со сканером',
        'Опыт не требуется — обучение в первую смену',
        'Наличие паспорта и документов для оформления',
      ],
      schedule: 'Дневные или ночные смены по 11 часов (6/1)',
      image_url: '/src/assets/images/vacancy_logistics_warehouse_1797864618565.jpg',
      status: 'active',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'vac-4',
      title: 'Водитель электропогрузчика / ричтрака',
      sector: 'Логистика',
      city: 'Екатеринбург',
      region: 'Свердловская область',
      company_name: 'УралТрансСклад',
      shift_rate: 4900,
      default_shifts: 30,
      rotation_label: '30/15',
      housing: true,
      meals: false,
      travel_compensation: true,
      promo_label: null,
      promo_bonus: 0,
      description:
        'Размещение и снятие паллет на стеллажном хранении высотой до 9 метров. Современный парк техники Jungheinrich. Компенсация проезда до 4 000 ₽ при отработке полной вахты, заселение в день приезда.',
      requirements: [
        'Удостоверение тракториста-машиниста категории B или C',
        'Опыт работы на ричтраке от 6 месяцев',
        'Уверенное маневрирование в узких проходах',
      ],
      schedule: 'График 6/1 по 11 часов, еженедельный аванс 5 000 ₽',
      image_url: '/src/assets/images/vacancy_logistics_driver_1797864619417.jpg',
      status: 'active',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'vac-5',
      title: 'Оператор линии ЧПУ',
      sector: 'Производство',
      city: 'Калуга',
      region: 'Калужская область',
      company_name: 'ПромТехДеталь',
      shift_rate: 5200,
      default_shifts: 45,
      rotation_label: '45/15',
      housing: true,
      meals: true,
      travel_compensation: true,
      promo_label: 'Бонус +8 000 ₽ за повторную вахту',
      promo_bonus: 8000,
      description:
        'Серийная металлообработка на вертикально-фрезерных станках с ЧПУ. Чистый, хорошо освещённый цех с системой климат-контроля. Бесплатное проживание в квартирах по 2 человека в комнате, дотация на питание в столовой завода.',
      requirements: [
        'Опыт работы оператором станков с ЧПУ от 1 года',
        'Навыки работы со штангенциркулем и микрометром',
        'Ответственность за качество выпускаемых деталей',
      ],
      schedule: 'Сменный график 2/2 или 6/1 по согласованию (11 часов)',
      image_url: '/src/assets/images/vacancy_production_operator_1797864619275.jpg',
      status: 'active',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'vac-6',
      title: 'Охранник 4–6 разряда на КПП',
      sector: 'Охрана',
      city: 'Сургут',
      region: 'ХМАО — Югра',
      company_name: 'Щит-Север Безопасность',
      shift_rate: 3900,
      default_shifts: 30,
      rotation_label: '30/30',
      housing: true,
      meals: true,
      travel_compensation: true,
      promo_label: 'Компенсация медкнижки 100%',
      promo_bonus: 0,
      description:
        'Пропускной и внутриобъектовый режим на производственно-логистическом комплексе. Отапливаемый пост КПП с видеонаблюдением и комнатой отдыха. Форменное обмундирование выдаётся бесплатно, стабильные выплаты дважды в месяц без задержек.',
      requirements: [
        'Наличие УЧО 4–6 разряда',
        'Дисциплинированность и вежливое общение',
        'Базовые навыки работы с системой контроля доступа',
      ],
      schedule: 'Суточные или 12-часовые дежурства по графику вахты',
      image_url: '/src/assets/images/vacancy_security_officer_1797864619932.jpg',
      status: 'active',
      created_at: now,
      updated_at: now,
    },
  ];
}

export function createSeedApplications(): ApplicationRecord[] {
  return [
    {
      id: 'app-101',
      candidate_name: 'Алексей Морозов',
      candidate_phone: '+7 (912) 450-18-32',
      candidate_city: 'Челябинск',
      vacancy_ids: ['vac-1', 'vac-2'],
      vacancy_titles: ['Монолитчик-арматурщик', 'Электрогазосварщик НАКС'],
      promo_code: 'BONUS5000',
      promo_bonus: 5000,
      status: 'interview',
      internal_note: 'Подтвердил НАКС до 2027 года, созвон с мастером участка в четверг в 10:00 МСК.',
      created_at: '2026-12-18T11:20:00.000Z',
      updated_at: '2026-12-19T08:15:00.000Z',
    },
    {
      id: 'app-102',
      candidate_name: 'Дмитрий Соколов',
      candidate_phone: '+7 (926) 711-04-89',
      candidate_city: 'Воронеж',
      vacancy_ids: ['vac-3'],
      vacancy_titles: ['Комплектовщик на автоматизированный склад'],
      promo_code: null,
      promo_bonus: 0,
      status: 'pending',
      internal_note: 'Ожидает уточнения даты заезда на объект в Подольске.',
      created_at: '2026-12-20T14:40:00.000Z',
      updated_at: '2026-12-20T14:40:00.000Z',
    },
  ];
}

export function loadVacancies(): VacancyRecord[] {
  const raw = readRaw(VACANCIES_KEY);
  if (!raw) {
    const seeded = createSeedVacancies();
    writeRaw(VACANCIES_KEY, JSON.stringify(seeded));
    return seeded;
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as VacancyRecord[];
    }
  } catch {
    // Re-seed corrupted storage
  }
  const seeded = createSeedVacancies();
  writeRaw(VACANCIES_KEY, JSON.stringify(seeded));
  return seeded;
}

export function saveVacancies(records: VacancyRecord[]): void {
  writeRaw(VACANCIES_KEY, JSON.stringify(records));
}

export function loadApplications(): ApplicationRecord[] {
  const raw = readRaw(APPLICATIONS_KEY);
  if (!raw) {
    const seeded = createSeedApplications();
    writeRaw(APPLICATIONS_KEY, JSON.stringify(seeded));
    return seeded;
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as ApplicationRecord[];
    }
  } catch {
    // Re-seed corrupted storage
  }
  const seeded = createSeedApplications();
  writeRaw(APPLICATIONS_KEY, JSON.stringify(seeded));
  return seeded;
}

export function saveApplications(records: ApplicationRecord[]): void {
  writeRaw(APPLICATIONS_KEY, JSON.stringify(records));
}

/** Helper primarily for unit tests to reset state cleanly. */
export function resetStore(): void {
  const vacancies = createSeedVacancies();
  const applications = createSeedApplications();
  saveVacancies(vacancies);
  saveApplications(applications);
}
