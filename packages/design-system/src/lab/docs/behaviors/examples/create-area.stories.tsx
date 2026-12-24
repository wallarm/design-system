import { useState } from 'react';

import {
  type AreaReason,
  type AreaValue,
  type ChangeDetails,
  createArea,
  createChange,
  definePrimitive,
  paintStyle,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cardRecipe, cn, focusRingClasses } from '../../../../recipes';

// The primitive of the "createArea" page, as the page writes it: an XY pad whose thumb is painted
// from the store, so a drag renders nothing.

interface PadState {
  value: AreaValue;
}

interface PadOptions {
  defaultValue?: AreaValue;
  onValueChange?: (value: AreaValue, details: ChangeDetails<AreaReason>) => void;
  onValueCommit?: (value: AreaValue, details: { reason: AreaReason; event?: Event }) => void;
}

const pad = definePrimitive({
  name: 'pad',
  options: { defaultValue: 'value', onValueCommit: 'callback' },
  state: (options: PadOptions): PadState => ({ value: options.defaultValue ?? { x: 0.5, y: 0.5 } }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      area: createArea<PadState>(ctx, {
        value: state => state.value,
        set: (value, details) => change('value', value, details),
        onCommit: (value, details) => ctx.options().onValueCommit?.(value, details),
        x: () => ({ min: 0, max: 1, step: 0.01, label: 'Pan' }),
        y: () => ({ min: 0, max: 1, step: 0.01, label: 'Volume' }),
      }),
    };
  },
  slots: {
    root: {},
    surface: {
      on: { pointerdown: (event, { el, api }) => api.area.pointerdown(event, el) },
    },
    thumb: {
      role: 'slider',
      focus: 'tab-stop',
      attrs: (state, { api }) => {
        const { role: _role, ...attrs } = api.area.thumbAttrs(state);
        return { 'aria-label': 'Pan and volume', ...attrs };
      },
      bind: (el, { api, store }) =>
        paintStyle(el, () => api.area.thumbStyle(store.get()), store.subscribe),
      on: {
        keydown: (event, { api }) => {
          api.area.keydown(event);
        },
      },
    },
  },
});

const Pad = createParts(pad, { root: 'div', surface: 'div', thumb: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Moving and resizing/createArea',
  component: Pad.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Pad.Root>;

export default meta;

const surface = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'relative block size-200 touch-none gap-0 p-0 select-none',
);
// A dot centred on the point; `thumbStyle` places its corner there.
const thumb = cn(
  'size-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-border-strong-primary',
  'bg-bg-surface-1 shadow-sm rtl:translate-x-1/2',
  focusRingClasses,
);
const column = 'flex flex-col items-start gap-8';
const note = 'text-xs text-text-secondary';

/** Press anywhere on the pad: the dot jumps there, and follows a drag. Tab to the dot: Left and Right move pan 0.01, Up and Down volume, ten times as far with Shift; Page Up and Page Down move volume a tenth, Home and End take pan to its ends. */
export const Basic: StoryFn<typeof meta> = () => {
  const [committed, setCommitted] = useState('');
  const handleValueCommit = (value: AreaValue, details: { reason: AreaReason }) =>
    setCommitted(`${value.x.toFixed(2)}, ${value.y.toFixed(2)} (${details.reason})`);
  return (
    <div className={column}>
      <Pad.Root onValueCommit={handleValueCommit} data-testid='area-pad'>
        <Pad.Surface className={surface}>
          <Pad.Thumb className={thumb} />
        </Pad.Surface>
      </Pad.Root>
      <p className={note}>Last commit: {committed || 'none yet'}</p>
    </div>
  );
};
