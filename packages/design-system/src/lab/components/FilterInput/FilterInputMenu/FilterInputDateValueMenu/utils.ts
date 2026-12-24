import { isISODate, toISODate } from '@wallarm-org/behaviors';

import { MIN_DATE_STRING_LENGTH } from '../../../../../components/FilterInput/FilterInputMenu/FilterInputDateValueMenu/constants';

/**
 * A typed date (ISO or a locale string such as the chip's `Mar 6, 2026`) as an ISO date, or
 * undefined. Shorter than `MIN_DATE_STRING_LENGTH` is a preset (`7d`), not a date. 1:1 with DS's
 * Ark `parseDate` plus the native fallback: an impossible ISO day rolls over (`2026-02-30` →
 * `2026-03-01` in V8), and what `new Date` reads depends on the engine (R176).
 */
export const tryParseDateValue = (text: string | undefined): string | undefined => {
  if (!text || text.length < MIN_DATE_STRING_LENGTH) return undefined;
  // ponytail: native `new Date(text)` fallback, as DS; the kernel `parseDate(text, 'en-US')` is the
  // backlog upgrade (it rejects `2026-02-30` instead of rolling it to March 1).
  return isISODate(text) ? text : toISODate(new Date(text));
};
