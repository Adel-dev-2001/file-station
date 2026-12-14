// Update this date whenever Privacy Policy or Terms of Service text changes.
export const LEGAL_LAST_UPDATED = '2026-11-22';

// Fixed copyright year so footer output stays deterministic across client clocks and prerenders.
export const COPYRIGHT_YEAR = 2026;

export function formatLegalDate(locale: string): string {
  const [year, month, day] = LEGAL_LAST_UPDATED.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
