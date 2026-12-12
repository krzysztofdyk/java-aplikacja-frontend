import type { DateRange } from '../api/types.ts';

// Dates are texts such as 2027-07-01, so they can be compared directly. The house is free again on the day of departure.

export const overlaps = (a: DateRange, b: DateRange) => a.startDate < b.endDate && b.startDate < a.endDate;

/** Can somebody arrive on this day? */
export const isNightTaken = (day: string, taken: DateRange[]) => taken.some((stay) => stay.startDate <= day && day < stay.endDate);

/** What is wrong with the stay, or null. */
export function stayProblem(stay: DateRange, taken: DateRange[]): string | null {
  if (stay.endDate <= stay.startDate) return 'Wyjazd musi być później niż przyjazd.';
  return taken.some((other) => overlaps(stay, other)) ? 'Dom jest już zarezerwowany w tym terminie.' : null;
}

/** The dates of a house contain the reservation being changed; without this it would block itself. */
export function withoutOwn(taken: DateRange[], own?: DateRange): DateRange[] {
  return own ? taken.filter((stay) => stay.startDate !== own.startDate || stay.endDate !== own.endDate) : taken;
}
