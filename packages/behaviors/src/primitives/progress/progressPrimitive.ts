// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import {
  finite,
  formatGaugeValue,
  type GaugeOptions,
  type GaugeSettings,
  gaugeApi,
  gaugeAria,
  gaugeSettings,
  indicatorStyle,
  labelledBy,
  percentBetween,
  roundPercent,
} from '../../behaviors/text-and-numbers/gauge';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import { bindPageLocale } from '../../text/locale';

/**
 * Whether the task's progress is unknown, under way, or done.
 * @experimental
 */
export type ProgressStatus = 'indeterminate' | 'progressing' | 'complete';

/**
 * The options `progress` takes. A component takes them as props on its root.
 * @experimental
 */
export interface ProgressOptions extends GaugeOptions {
  /**
   * How far the task has come, between `min` and `max`; outside them it reads as the nearest
   * bound. Null (the default) means it's under way but how far is unknown: the bar is
   * indeterminate.
   */
  value?: number | null;
}

/**
 * What render functions and state-based class names receive.
 * @experimental
 */
export interface ProgressState {
  /** The value, or null while indeterminate. */
  value: number | null;
  /** Where the value sits between `min` and `max`, from 0 to 100, or null while indeterminate. */
  percent: number | null;
  /** Whether the progress is unknown, under way, or done. */
  status: ProgressStatus;
}

/**
 * What the Value part's render functions receive.
 * @experimental
 */
export interface ProgressValueState extends ProgressState {
  /** The formatted value, like "40%". Empty while indeterminate. */
  text: string;
}

/**
 * The state `progress` keeps: its settings, the value, and its labels. Parts read it; render functions get `ProgressState`.
 * @experimental
 */
export interface ProgressStoreState extends GaugeSettings {
  value: number | null;
  /** How many Label parts are on the page. Any of them names the bar. */
  labels: number;
  bound: boolean;
}

const readValue = (options: ProgressOptions) =>
  options.value === null || options.value === undefined ? null : finite(options.value, 0);

const percentOf = (state: ProgressStoreState) =>
  state.value === null ? null : percentBetween(state.value, state.min, state.max);

function statusOf(state: ProgressStoreState): ProgressStatus {
  if (state.value === null) return 'indeterminate';
  return state.value >= state.max ? 'complete' : 'progressing';
}

function progressState(state: ProgressStoreState): ProgressState {
  return { value: state.value, percent: percentOf(state), status: statusOf(state) };
}

const progressText = (state: ProgressStoreState) => formatGaugeValue(state.value, state);

// Every part carries the status, so any of them can style it.
function statusAttrs(state: ProgressStoreState) {
  const status = statusOf(state);
  return {
    'data-indeterminate': status === 'indeterminate' ? '' : undefined,
    'data-progressing': status === 'progressing' ? '' : undefined,
    'data-complete': status === 'complete' ? '' : undefined,
  };
}

const settings = (options: ProgressOptions) => ({
  ...gaugeSettings(options),
  value: readValue(options),
});

/**
 * A progress bar (WAI-ARIA `progressbar`): the root carries the role, `aria-valuemin`/`max`,
 * `aria-valuenow` (clamped to the bounds, left out while indeterminate) and `aria-valuetext` (the
 * formatted value, or `getValueLabel`'s); Label parts name it; the indicator is as wide as the
 * value; every part carries `data-indeterminate`/`data-progressing`/`data-complete` (complete at
 * `value >= max`); the root sets `--progress-value`. The value formats in the page's locale once
 * bound (English on the server). Differs from UI SDK: `valueText: false` leaves `aria-valuetext`
 * off and the Value part's `live` makes it a polite live region instead of hiding it (both for the
 * DS Progress, which names its bar with the value and announces the visible text); inline styles
 * are style objects.
 * @experimental
 */
export const progress = definePrimitive({
  name: 'progress',
  options: {
    min: 'number',
    max: 'number',
    format: 'value',
    locale: 'string',
    getValueLabel: 'value',
    valueText: 'boolean',
    value: 'number',
  },
  state: (options: ProgressOptions): ProgressStoreState => ({
    ...settings(options),
    labels: 0,
    bound: false,
    pageLocale: null,
  }),
  sync: settings,
  // `value` is a reading, not state a user changes, so it has no `onValueChange`.
  controlled: [],
  api: ({ store }) => gaugeApi(store),
  agent: {
    read: state => ({ value: state.value, status: statusOf(state) }),
  },
  slots: {
    root: {
      role: 'progressbar',
      state: progressState,
      attrs: (state, view) => {
        const percent = percentOf(state);
        return {
          ...gaugeAria(state.value, state),
          'aria-labelledby': labelledBy(state, view.id('label'), view.props['aria-label']),
          ...statusAttrs(state),
          // For anything else that should follow the value, like a gradient stop.
          style: percent === null ? undefined : { '--progress-value': `${roundPercent(percent)}%` },
        };
      },
      bind: (el, { store }) => {
        bindPageLocale(el, pageLocale => store.set({ pageLocale }));
        store.set({ bound: true });
        return () => store.set({ bound: false });
      },
    },
    track: { state: progressState, attrs: statusAttrs },
    // Placed with inline styles, from the track's start, as wide as the value.
    indicator: {
      state: progressState,
      attrs: state => ({ ...statusAttrs(state), style: indicatorStyle(percentOf(state)) }),
    },
    label: {
      state: progressState,
      attrs: (state, view) => ({ id: view.id('label'), ...statusAttrs(state) }),
      bind: (_el, { api }) => api.label(),
    },
    // The bar reads the value through `aria-valuetext`. Chromium still exposes a progressbar's
    // text, so the visible value is hidden to keep it from being read twice. Ours: `live` makes it
    // a polite live region instead, for a bar that announces its visible text (the DS Progress).
    value: {
      props: slotProps<{ live?: boolean }>({ live: 'boolean' }),
      state: (state): ProgressValueState => ({
        ...progressState(state),
        text: progressText(state),
      }),
      attrs: (state, { props }) => ({
        ...statusAttrs(state),
        'aria-hidden': props.live ? undefined : 'true',
        'aria-live': props.live ? 'polite' : undefined,
      }),
    },
  },
});
