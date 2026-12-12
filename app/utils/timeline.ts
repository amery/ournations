/**
 * Dates the interface marks on the time scrubber, shared by divisions and
 * components so neither has to import the other.
 */

/** Year the Berlin Conference opened the "Scramble for Africa". */
export const BERLIN_CONFERENCE = 1884;

/** Starting year when no division is dated. */
export const DEFAULT_YEAR = 1500;

/** The broad era a year falls in, shown beside the scrubber's year. */
export function eraOf(year: number): string {
  if (year < 1600) return 'Age of contact';
  if (year < 1800) return 'Early modern empires';
  if (year < BERLIN_CONFERENCE) return 'Revolutions & consolidation';
  if (year < 1945) return 'High imperialism';
  if (year < 1994) return 'Decolonisation';
  return 'Contemporary';
}
