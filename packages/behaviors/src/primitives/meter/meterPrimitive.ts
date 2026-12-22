// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import {
  finite,
  formatGaugeValue,
  type GaugeLabelDetails,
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
import { definePrimitive } from '../../kernel/definePrimitive';
import { bindPageLocale } from '../../text/locale';

/**
 * What `getValueLabel` receives after the value.
 * @experimental
 */
export type MeterLabelDetails = GaugeLabelDetails<number>;

/**
 * The options `meter` takes. A component takes them as props on its root.
 * @experimental
 */
export interface MeterOptions extends GaugeOptions<number> {
  /**
   * The reading, between `min` and `max`. Outside them, the fill, the percentage and
   * `aria-valuenow` are clamped, while the state keeps the value as given. A meter always has a
   * value, since there's no busy state; a missing or non-finite one reads as `min`.
   */
  value: number;
}

/**
 * What render functions and state-based class names receive.
 * @experimental
 */
export interface MeterState {
  /** The value, as given. */
  value: number;
  /** Where the value sits between `min` and `max`, from 0 to 100. */
  percent: number;
}

/**
 * What the Value part's render functions receive.
 * @experimental
 */
export interface MeterValueState extends MeterState {
  /** The formatted value, like "40%". */
  text: string;
}

/**
 * The state `meter` keeps: its settings, the value, and its labels. Parts read it; render functions get `MeterState`.
 * @experimental
 */
export interface MeterStoreState extends GaugeSettings {
  value: number;
  /** How many Label parts are on the page. Any of them names the meter. */
  labels: number;
  bound: boolean;
}

const percentOf = (state: MeterStoreState) => percentBetween(state.value, state.min, state.max);

const meterState = (state: MeterStoreState): MeterState => ({
  value: state.value,
  percent: percentOf(state),
});

// The value is never null, so `getValueLabel` never receives null, and the settings Progress
// shares take the meter's narrower function as their own. A missing or non-finite value reads as
// the minimum: an empty meter.
function settings(options: MeterOptions) {
  const shared = gaugeSettings(options as GaugeOptions);
  return { ...shared, value: finite(options.value, shared.min) };
}

/**
 * A meter (WAI-ARIA `meter`): a reading within known bounds, like disk usage or a score, never
 * the progress of a task (that's `progress`). The root carries the role, `aria-valuemin`/`max`,
 * `aria-valuenow` (clamped) and `aria-valuetext`; Label parts name it; the indicator is as wide as
 * the value; the root sets `--meter-value`. No status attributes. Differs from UI SDK: inline
 * styles are style objects, and `valueText: false` leaves `aria-valuetext` off.
 * @experimental
 */
export const meter = definePrimitive({
  name: 'meter',
  options: {
    min: 'number',
    max: 'number',
    format: 'value',
    locale: 'string',
    getValueLabel: 'value',
    valueText: 'boolean',
    value: 'number',
  },
  state: (options: MeterOptions): MeterStoreState => ({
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
    read: state => ({ value: state.value }),
  },
  slots: {
    root: {
      role: 'meter',
      state: meterState,
      attrs: (state, view) => ({
        ...gaugeAria(state.value, state),
        'aria-labelledby': labelledBy(state, view.id('label'), view.props['aria-label']),
        // For anything else that should follow the value, like a ring's sweep.
        style: { '--meter-value': `${roundPercent(percentOf(state))}%` },
      }),
      bind: (el, { store }) => {
        bindPageLocale(el, pageLocale => store.set({ pageLocale }));
        store.set({ bound: true });
        return () => store.set({ bound: false });
      },
    },
    track: { state: meterState },
    // Placed with inline styles, from the track's start, as wide as the value.
    indicator: {
      state: meterState,
      attrs: state => ({ style: indicatorStyle(percentOf(state)) }),
    },
    label: {
      state: meterState,
      attrs: (_state, view) => ({ id: view.id('label') }),
      bind: (_el, { api }) => api.label(),
    },
    // The meter reads the value through `aria-valuetext`. Chromium still exposes a meter's text,
    // so the visible value is hidden to keep it from being read twice.
    value: {
      state: (state): MeterValueState => ({
        ...meterState(state),
        text: formatGaugeValue(state.value, state),
      }),
      attrs: () => ({ 'aria-hidden': 'true' }),
    },
  },
});
