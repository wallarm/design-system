import {
  type DateInputFormat,
  type DateInputSegmentData,
  type EditableType,
  type HourCycle,
  hourCycleOf,
  type LayoutItem,
  layoutOf,
  monthNames,
} from '@wallarm-org/behaviors';

import type { DateOrder } from '../../../../components/DateFormatProvider/context';

/** Where a layout item comes from: DS inserts its own date literals, the locale writes the time. */
export type DsLayoutItem = LayoutItem & { origin: 'ds' | 'locale' };

// Bidi isolates and marks (U+2066–U+2069, U+200E/F): react-aria wraps the hour in them; DS drops
// none, the lab drops all (OB-R10).
const BIDI = /[⁦-⁩‎‏]/g;

const localeItems = (items: LayoutItem[]): DsLayoutItem[] =>
  items.flatMap(item => {
    if (item.type !== 'literal') return [{ ...item, origin: 'locale' as const }];
    const text = item.text.replace(BIDI, '');
    return text ? [{ type: 'literal' as const, text, origin: 'locale' as const }] : [];
  });

const ds = (type: LayoutItem['type'], text = ''): DsLayoutItem => ({ type, text, origin: 'ds' });

/**
 * The DS segment layout (`TemporalSegmentGroup.tsx:50-171`): `day ' ' month ', ' year` or
 * `month ' ' day ', ' year`, then `' '` and the locale's time items from its first hour **or**
 * AM/PM item (OB-DI17: DS slices from `hour` and loses a leading AM/PM in ko-KR / ja-JP / zh-TW).
 * A time alone keeps the locale's layout.
 */
export function dsLayout(
  order: DateOrder,
  types: EditableType[],
  format: DateInputFormat,
): DsLayoutItem[] {
  const locale = localeItems(layoutOf(format));
  if (!types.includes('day')) return locale;
  const date =
    order === 'month-first'
      ? [ds('month'), ds('literal', ' '), ds('day')]
      : [ds('day'), ds('literal', ' '), ds('month')];
  date.push(ds('literal', ', '), ds('year'));
  const start = locale.findIndex(item => item.type === 'hour' || item.type === 'dayPeriod');
  if (start < 0) return date;
  return [...date, ds('literal', ' '), ...locale.slice(start)];
}

const MONTHS = monthNames('en-US', 'short');

/**
 * The DS segment text (`TemporalSegment.tsx:8-16`, `TemporalSegmentGroup.tsx:88-91`): an English
 * short month whatever the locale (OB-D7 / OB-DI16), a day and a year without leading zeros, an
 * upper-case AM/PM, a time digit being typed padded (`1` → `01`). Placeholders are the kernel's
 * (`dd` / `mm` / `yyyy` lower-cased in the locale, `––`).
 */
export function dsSegmentText(segment: DateInputSegmentData): string {
  const { type, text, value, placeholder } = segment;
  if (type === 'month' && value !== null && !placeholder) return MONTHS[value - 1] ?? text;
  if (type === 'day' && !placeholder && text.length === 2 && text[0] === '0') return text.slice(1);
  if (type === 'dayPeriod') return text.toUpperCase();
  // react-aria formats the year `numeric`: 21, not the kernel's padded 0021 (oracle D7).
  if (type === 'year' && !placeholder) return text.replace(/^0+(?=\d)/, '');
  // react-aria shows a time digit being typed padded (`01`, `03`); the kernel shows it as typed.
  if ((type === 'hour' || type === 'minute' || type === 'second') && !placeholder) {
    return text.padStart(2, '0');
  }
  return text;
}

/** The hour cycle a lab input shows: `DateFormatProvider`'s, else the locale's (`en-US` before connect). */
export const resolveHourCycle = (provider: 12 | 24 | undefined, locale: string | null): HourCycle =>
  provider ?? hourCycleOf(locale ?? 'en-US');

/** The kernel `layout` option per DS order: module functions, so the root's options stay equal. */
export const dsLayouts: Record<
  DateOrder,
  (types: EditableType[], format: DateInputFormat) => DsLayoutItem[]
> = {
  'day-first': (types, format) => dsLayout('day-first', types, format),
  'month-first': (types, format) => dsLayout('month-first', types, format),
};
