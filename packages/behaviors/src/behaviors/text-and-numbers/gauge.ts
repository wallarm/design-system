// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// Progress and Meter show a number between bounds as a bar. This module holds where the value
// sits, how it reads, and the attributes and inline styles of their track, indicator, label and
// value parts. Pure, so it runs on the server. Ours: inline styles are React style objects (our
// slots' `style`), `NumberFormat` is `Intl.NumberFormatOptions` or a function, and `valueText:
// false` leaves `aria-valuetext` off (the DS Progress names its bar with the value instead).

import { localeOf } from '../../text/locale';
import { formatNumber } from '../../text/number';
import { clamp } from '../../text/numberSteps';

/**
 * How a gauge's value reads: `Intl.NumberFormat` options, or a function of the value.
 * @experimental
 */
export type NumberFormat = Intl.NumberFormatOptions | ((value: number) => string);

/**
 * What `getValueLabel` receives after the value. `Value` is `number` for a meter, which always has
 * one, and `number | null` for a progress bar.
 * @experimental
 */
export interface GaugeLabelDetails<Value extends number | null = number | null> {
  /** The value as `format` and `locale` show it. Empty while there is no value. */
  formatted: string;
  /** Where the value sits between `min` and `max`, from 0 to 100. Null while there is no value. */
  percent: number | (Value & null);
  /** The lowest value. */
  min: number;
  /** The highest value. */
  max: number;
}

/**
 * The options Progress and Meter share. `Value` is the type of the value they show.
 * @experimental
 */
export interface GaugeOptions<Value extends number | null = number | null> {
  /** The lowest value. Defaults to 0. */
  min?: number;
  /** The highest value; one below `min` is `min`. Defaults to 100. */
  max?: number;
  /**
   * How the value reads, for screen readers and the Value part: `Intl.NumberFormat` options, or a
   * function of the value. A percent style shows where the value sits between `min` and `max`; any
   * other style shows the value itself, like `{ style: 'unit', unit: 'gigabyte' }`. Defaults to
   * `{ style: 'percent' }`.
   */
  format?: NumberFormat;
  /**
   * The locale the value is formatted in. Defaults to the page's `lang`, or the browser's language
   * without one, once the page is interactive. Server markup uses English until then, so it never
   * disagrees with the client.
   */
  locale?: string;
  /**
   * The text screen readers announce for the value, when the formatted value says too little, like
   * "3 of 12 files". It receives the value, null while a progress bar is indeterminate, and
   * details: the `formatted` value, its `percent`, `min` and `max`.
   */
  getValueLabel?: (value: Value, details: GaugeLabelDetails<Value>) => string;
  /**
   * Whether the root announces the value as `aria-valuetext`. Defaults to `true` (UI SDK). Ours:
   * `false` leaves it off, for a bar its `aria-label` already names with the value (the DS
   * Progress's "70%"), which would otherwise be read twice.
   */
  valueText?: boolean;
}

/**
 * The settings a gauge's parts render from, kept in its state so a change re-renders them.
 * @experimental
 */
export interface GaugeSettings<Value extends number | null = number | null> {
  min: number;
  max: number;
  format: NumberFormat | undefined;
  locale: string | undefined;
  getValueLabel: GaugeOptions<Value>['getValueLabel'];
  valueText: boolean;
  /**
   * The page's language, read once the root binds. Null on the server and until then, so the
   * first render matches the server's.
   */
  pageLocale?: string | null;
}

/** A maximum below the minimum is the minimum. @internal */
export function gaugeSettings<Value extends number | null>(
  options: GaugeOptions<Value>,
): GaugeSettings<Value> {
  const min = finite(options.min, 0);
  return {
    min,
    max: Math.max(min, finite(options.max, 100)),
    format: options.format,
    locale: options.locale,
    getValueLabel: options.getValueLabel,
    valueText: options.valueText ?? true,
  };
}

/** `value` when it is a finite number, else `fallback`. @internal */
export function finite(value: number | null | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Where a value sits between the bounds, from 0 to 100, clamped. @internal */
export function percentBetween(value: number, min: number, max: number): number {
  if (max <= min) return value >= max ? 100 : 0;
  return ((clamp(value, min, max) - min) / (max - min)) * 100;
}

/**
 * The value as `format` shows it: a percent style formats the share of the range, so 30 of 0 to
 * 60 reads 50%; any other style formats the value as it is. Empty for no value. The text the Value
 * part shows, for a component that renders it outside the root (`useSlotState`).
 * @experimental
 */
export function formatGaugeValue(
  value: number | null,
  settings: Omit<GaugeSettings, 'getValueLabel'>,
): string {
  if (value === null) return '';
  const { format, min, max } = settings;
  const locale = localeOf(settings);
  if (typeof format === 'function') return format(value);
  if (format && format.style !== 'percent') return formatNumber(value, locale, format);
  return formatNumber(
    percentBetween(value, min, max) / 100,
    locale,
    format ?? { style: 'percent' },
  );
}

// What screen readers announce: the custom label, or the formatted value.
function gaugeValueText<Value extends number | null>(value: Value, settings: GaugeSettings<Value>) {
  if (!settings.valueText) return undefined;
  const formatted = formatGaugeValue(value, settings);
  if (!settings.getValueLabel) return formatted || undefined;
  const percent = value === null ? value : percentBetween(value, settings.min, settings.max);
  return settings.getValueLabel(value, {
    formatted,
    percent,
    min: settings.min,
    max: settings.max,
  });
}

/**
 * The range attributes of the root, which carries the role. A value of null leaves
 * `aria-valuenow` out, which is how a busy, indeterminate bar reads.
 * @internal
 */
export function gaugeAria<Value extends number | null>(
  value: Value,
  settings: GaugeSettings<Value>,
) {
  return {
    'aria-valuemin': String(settings.min),
    'aria-valuemax': String(settings.max),
    'aria-valuenow': value === null ? undefined : String(clamp(value, settings.min, settings.max)),
    'aria-valuetext': gaugeValueText(value, settings),
  };
}

/** A percent rounded to four decimals, for inline styles. @internal */
export function roundPercent(percent: number): number {
  return Math.round(percent * 1e4) / 1e4;
}

/**
 * The indicator fills the track from its start, so it needs only a width. Right to left,
 * `inset-inline-start` starts from the right by itself.
 * @internal
 */
export function indicatorStyle(percent: number | null) {
  return percent === null
    ? undefined
    : { insetInlineStart: '0', width: `${roundPercent(percent)}%` };
}

/**
 * Until the root binds, like on a server, it points at a label wherever one renders, so the
 * server's HTML names it. Binding keeps it only with a label. A reference outranks
 * `aria-label`, so the author's non-blank `aria-label` drops it (UI SDK 387c19c0).
 * @internal
 */
export const labelledBy = (
  state: { labels: number; bound: boolean },
  labelId: string,
  authorLabel?: unknown,
) =>
  typeof authorLabel === 'string' && authorLabel.trim() !== ''
    ? undefined
    : state.labels || !state.bound
      ? labelId
      : undefined;

/**
 * What Progress and Meter set up: Label parts name the root while any is on the page. `label()`
 * counts one in and returns its cleanup.
 * @internal
 */
export function gaugeApi(store: {
  get: () => { labels: number };
  set: (patch: { labels: number }) => void;
}) {
  return {
    label: () => {
      store.set({ labels: store.get().labels + 1 });
      let bound = true;
      return () => {
        if (!bound) return;
        bound = false;
        store.set({ labels: store.get().labels - 1 });
      };
    },
  };
}
