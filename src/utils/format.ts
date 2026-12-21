import type { VacancyDTO } from '../api/types';

export function formatRub(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toLocaleString('ru-RU')} ₽`;
}

export function formatDateRu(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatConditionsList(
  vacancy: Pick<VacancyDTO, 'housing' | 'meals' | 'travelCompensation'>
): string[] {
  const items: string[] = [];
  if (vacancy.housing) items.push('Проживание');
  if (vacancy.meals) items.push('Питание');
  if (vacancy.travelCompensation) items.push('Проезд');
  return items;
}
