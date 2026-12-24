import { useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createResize,
  definePrimitive,
  type ResizeBox,
  type ResizeDraft,
  type ResizeHandle,
  type ResizeReason,
  slotProps,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cardRecipe,
  cn,
  focusRingClasses,
} from '../../../../recipes';

// The primitive of the "createResize" page, as the page writes it: one frame on a stage, with
// handles on its edges and corners, a size label that follows the drag, and two buttons that
// change the frame from code.

interface FrameState {
  boxes: Record<string, ResizeBox>;
  /** The box a pointer is dragging, or `null`. */
  draft: ResizeDraft | null;
}

interface FrameOptions {
  defaultBox: ResizeBox;
  /** Width over height to keep, like `16 / 9`. */
  aspect?: number;
  onBoxesChange?: (value: Record<string, ResizeBox>, details: ChangeDetails<ResizeReason>) => void;
}

const START: ResizeBox = { x: 92, y: 52, width: 136, height: 96 };

const frame = definePrimitive({
  name: 'frame',
  options: { defaultBox: 'value', aspect: 'number' },
  state: (options: FrameOptions): FrameState => ({
    boxes: { frame: options.defaultBox },
    draft: null,
  }),
  api: ctx => {
    const change = createChange(ctx);
    return {
      resize: createResize<FrameState>(ctx, {
        boxes: state => state.boxes,
        draft: 'draft',
        set: (value, details) => change('boxes', value, details),
        min: () => ({ width: 64, height: 40 }),
        bounds: () => ({ left: 0, top: 0, right: 320, bottom: 200 }),
        aspect: () => ctx.options().aspect,
        step: () => 4,
        label: () => 'Frame',
      }),
    };
  },
  slots: {
    root: {},
    box: {
      on: {
        pointerdown: (event, { el, api }) => api.resize.pointerdown(event, 'frame', 'move', el),
      },
      bind: (el, { api }) => api.resize.bindStyle(el, 'frame'),
    },
    handle: {
      props: slotProps<{ handle: ResizeHandle }>({ handle: true }),
      attrs: (_state, { api, props }) => ({
        type: 'button',
        ...api.resize.handleAttrs(props.handle),
      }),
      on: {
        pointerdown: (event, { el, api, props }) =>
          api.resize.pointerdown(event, 'frame', props.handle, el),
        keydown: (event, { api, props }) => {
          api.resize.keydown(event, 'frame', props.handle);
        },
      },
      bind: (el, { api, props }) => api.resize.bindHandle(el, props.handle),
    },
    // The size as it shows now, painted on each store change, so it follows the drag.
    size: {
      attrs: () => ({ 'aria-hidden': true }),
      bind: (el, { api, store }) => {
        const paint = () => {
          const box = api.resize.box(store.get(), 'frame');
          el.textContent = box ? `${Math.round(box.width)} × ${Math.round(box.height)}` : '';
        };
        paint();
        return store.subscribe(paint);
      },
    },
    grow: {
      attrs: () => ({ type: 'button' }),
      press: ({ api }) => {
        api.resize.resizeBy('frame', 'se', 40, 40);
      },
    },
    reset: {
      attrs: () => ({ type: 'button' }),
      press: ({ api }) => {
        api.resize.resizeTo('frame', START);
      },
    },
  },
});

const Frame = createParts(frame, {
  root: 'div',
  box: 'div',
  handle: 'button',
  size: 'span',
  grow: 'button',
  reset: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Moving and resizing/createResize',
  component: Frame.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Frame.Root>;

export default meta;

const stage = cn(
  cardRecipe({ color: 'secondary', interactive: false, disabled: false }),
  'relative block h-200 w-320 min-w-0 shrink-0 gap-0 overflow-visible p-0',
);
const box = cn(
  'box-border grid cursor-move touch-none place-items-center select-none',
  'rounded-4 border border-border-strong-primary bg-bg-surface-1 shadow-sm',
);
const size = 'pointer-events-none font-mono text-xs text-text-secondary';
// A 10 px square on its box's edge or corner, placed by `data-resize-handle`, with a larger hit area.
// Physical sides, like the box: `boxStyle` places it with `left` and `top`, in either direction.
const handle = cn(
  'absolute box-border size-10 rounded-2 border border-border-strong-primary bg-bg-surface-1 p-0',
  'before:absolute before:-inset-6 before:content-[""] hover:bg-bg-strong-primary',
  focusRingClasses,
  '[&[data-resize-handle*=n]]:-top-5 [&[data-resize-handle*=s]]:-bottom-5',
  '[&[data-resize-handle*=e]]:-right-5 [&[data-resize-handle*=w]]:-left-5',
  '[&:is([data-resize-handle=n],[data-resize-handle=s])]:left-1/2',
  '[&:is([data-resize-handle=n],[data-resize-handle=s])]:-translate-x-1/2',
  '[&:is([data-resize-handle=e],[data-resize-handle=w])]:top-1/2',
  '[&:is([data-resize-handle=e],[data-resize-handle=w])]:-translate-y-1/2',
);
const button = cn(
  buttonBaseRecipe({ size: 'small', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const column = 'flex flex-col items-start gap-12';
const note = 'text-xs text-text-secondary';

const PLACES: [ResizeHandle, string][] = [
  ['nw', 'top left'],
  ['n', 'top'],
  ['ne', 'top right'],
  ['e', 'right'],
  ['se', 'bottom right'],
  ['s', 'bottom'],
  ['sw', 'bottom left'],
  ['w', 'left'],
];
const CORNERS = PLACES.filter(([name]) => name.length === 2);

/** Drag a handle to resize the frame, or drag the frame to move it. The size label follows the pointer, and the frame lands on a 4 px grid when you let go. Tab to a handle and press an arrow along its edge: the edge moves 4 px, 40 px with Shift. Escape during a drag puts the frame back. */
export const Basic: StoryFn<typeof meta> = () => {
  const [reason, setReason] = useState('');
  const handleBoxesChange = (
    _value: Record<string, ResizeBox>,
    details: ChangeDetails<ResizeReason>,
  ) => setReason(details.reason);
  return (
    <div className={column}>
      <Frame.Root
        defaultBox={START}
        onBoxesChange={handleBoxesChange}
        className={stage}
        data-testid='resize-frame'
      >
        <Frame.Box role='group' aria-label='Frame' className={box}>
          <Frame.Size className={size} />
          {PLACES.map(([name, place]) => (
            <Frame.Handle
              key={name}
              handle={name}
              aria-label={`Resize ${place}`}
              className={handle}
            />
          ))}
        </Frame.Box>
      </Frame.Root>
      <p className={note}>Last change: {reason || 'none yet'}</p>
    </div>
  );
};

/** Drag a corner: the frame keeps 16:9, following whichever edge moved further, then lands on the 4 px grid. It stops at the stage's edges and at the smallest size. */
export const Ratio: StoryFn<typeof meta> = () => (
  <Frame.Root
    defaultBox={{ x: 80, y: 55, width: 160, height: 90 }}
    aspect={16 / 9}
    className={stage}
    data-testid='resize-ratio'
  >
    <Frame.Box role='group' aria-label='Frame' className={box}>
      <Frame.Size className={size} />
      {CORNERS.map(([name, place]) => (
        <Frame.Handle key={name} handle={name} aria-label={`Resize ${place}`} className={handle} />
      ))}
    </Frame.Box>
  </Frame.Root>
);

/** Press Grow: the bottom right corner moves 40 px out, as an arrow key would, and stops at the stage's edge. Press Reset to put the frame back where it started. */
export const FromCode: StoryFn<typeof meta> = () => (
  <Frame.Root defaultBox={START} className={column} data-testid='resize-from-code'>
    <div className='flex gap-8'>
      <Frame.Grow className={button}>Grow</Frame.Grow>
      <Frame.Reset className={button}>Reset</Frame.Reset>
    </div>
    <div className={stage}>
      <Frame.Box role='group' aria-label='Frame' className={box}>
        <Frame.Size className={size} />
      </Frame.Box>
    </div>
  </Frame.Root>
);
