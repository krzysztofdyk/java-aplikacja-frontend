import dayjs from 'dayjs';
import 'dayjs/locale/pl';

dayjs.locale('pl');

export function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('pl-PL', { style: 'currency', currency, useGrouping: true }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

/** Prices of houses have no currency in the backend, so none is shown. */
export const wholeNumber = (value: number) => new Intl.NumberFormat('pl-PL', { useGrouping: true }).format(value);

export const dateTime = (value: string | null) => (value ? dayjs(value).format('D MMM YYYY, HH:mm') : '—');
export const date = (value: string) => dayjs(value).format('D MMM YYYY');
export const dateRange = (start: string, end: string) => `${date(start)} – ${date(end)}`;

export const fullName = (person: { firstName: string; lastName: string }) => `${person.firstName} ${person.lastName}`;

/** "1 noc", "2 noce", "5 nocy". */
export function plural(count: number, one: string, few: string, many: string): string {
  const last = count % 10;
  const teens = count % 100;
  const word = count === 1 ? one : last >= 2 && last <= 4 && (teens < 12 || teens > 14) ? few : many;
  return `${count} ${word}`;
}
export const nights = (count: number) => plural(count, 'noc', 'noce', 'nocy');
