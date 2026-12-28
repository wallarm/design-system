import { useState } from 'react';

import {
  type CanvasRect,
  type ChangeDetails,
  createChange,
  createViewport,
  definePrimitive,
  slotProps,
  type Viewport,
  type ViewportReason,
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

// The primitive of the "createViewport" page, as the page writes it: a board of nodes larger than
// its frame. The wheel and a drag on empty space pan, Ctrl or ⌘ with the wheel zooms, the buttons
// zoom and fit, and a node that takes focus scrolls into view.

interface Node {
  value: string;
  label: string;
  x: number;
  y: number;
}

// Each node is 120 × 48 in canvas units.
const NODE = { width: 120, height: 48 };

const NODES: Node[] = [
  { value: 'ingress', label: 'Ingress', x: 24, y: 24 },
  { value: 'filter', label: 'Filter node', x: 224, y: 104 },
  { value: 'api', label: 'API', x: 440, y: 40 },
  { value: 'auth', label: 'Auth', x: 120, y: 280 },
  { value: 'billing', label: 'Billing', x: 720, y: 360 },
];

// Every node's box, for Fit.
const everything: CanvasRect = {
  left: Math.min(...NODES.map(node => node.x)),
  top: Math.min(...NODES.map(node => node.y)),
  right: Math.max(...NODES.map(node => node.x + NODE.width)),
  bottom: Math.max(...NODES.map(node => node.y + NODE.height)),
};

interface BoardOptions {
  onViewportChange?: (viewport: Viewport, details: ChangeDetails<ViewportReason>) => void;
}

interface BoardState {
  viewport: Viewport;
}

const home: Viewport = { x: 0, y: 0, zoom: 1 };

const board = definePrimitive({
  name: 'board',
  state: (_options: BoardOptions): BoardState => ({ viewport: home }),
  api: ctx => {
    const change = createChange(ctx);
    // The frame, held for `surface`: its slot's `bind` sets it.
    let frame: HTMLElement | null = null;
    const viewport = createViewport<BoardState>(ctx, {
      key: 'viewport',
      surface: () => frame,
      set: (value, details) => change('viewport', value, details),
      minZoom: () => 0.25,
      maxZoom: () => 2,
    });
    return {
      viewport,
      holdFrame(el: HTMLElement | null) {
        frame = el;
      },
    };
  },
  slots: {
    root: {},
    frame: {
      attrs: () => ({ tabIndex: 0, 'aria-roledescription': 'board' }),
      on: {
        pointerdown: (event, { el, api }) => {
          if (event.target === el) api.viewport.pointerdown(event);
        },
        keydown: (event, { api }) => {
          api.viewport.keydown(event);
        },
      },
      bind: (el, { api }) => {
        api.holdFrame(el);
        // Not React's onWheel: it is passive, so Ctrl with the wheel would zoom the page too.
        el.addEventListener('wheel', api.viewport.wheel, { passive: false });
        return () => {
          api.holdFrame(null);
          el.removeEventListener('wheel', api.viewport.wheel);
        };
      },
    },
    world: { bind: (el, { api }) => api.viewport.bindStyle(el) },
    node: {
      props: slotProps<{ value: string }>({ value: true }),
      attrs: () => ({ tabIndex: 0 }),
      on: {
        focus: (_event, { el, api }) => {
          api.viewport.reveal(api.viewport.rectOf(el), { padding: 16 });
        },
      },
      bind: (el, { props }) => {
        const node = NODES.find(other => other.value === props.value);
        el.style.left = `${node?.x ?? 0}px`;
        el.style.top = `${node?.y ?? 0}px`;
      },
    },
    zoomIn: {
      attrs: () => ({ type: 'button', 'aria-label': 'Zoom in' }),
      press: ({ api }, event) => {
        api.viewport.zoomBy(1.25, undefined, { reason: 'zoom-press', event });
      },
    },
    zoomOut: {
      attrs: () => ({ type: 'button', 'aria-label': 'Zoom out' }),
      press: ({ api }, event) => {
        api.viewport.zoomBy(0.8, undefined, { reason: 'zoom-press', event });
      },
    },
    fit: {
      attrs: () => ({ type: 'button' }),
      press: ({ api }, event) => {
        api.viewport.fit(
          everything,
          { padding: { top: 16, right: 16, bottom: 48, left: 16 } },
          {
            reason: 'fit-press',
            event,
          },
        );
      },
    },
    reset: {
      attrs: () => ({ type: 'button' }),
      press: ({ api }, event) => {
        api.viewport.setViewport(home, { reason: 'imperative', event });
      },
    },
    zoom: {
      attrs: () => ({ 'aria-hidden': 'true' }),
      // Painted from the store, so a pan renders nothing.
      bind: (el, { store }) => {
        const paint = () => {
          el.textContent = `${Math.round(store.get().viewport.zoom * 100)}%`;
        };
        paint();
        return store.subscribe(paint);
      },
    },
  },
});

const Board = createParts(board, {
  root: 'div',
  frame: 'div',
  world: 'div',
  node: 'div',
  zoomIn: 'button',
  zoomOut: 'button',
  fit: 'button',
  reset: 'button',
  zoom: 'span',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Canvas/createViewport',
  component: Board.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Board.Root>;

export default meta;

const rootClass = 'flex w-[400px] max-w-full flex-col gap-8';
// The frame clips the world and takes the gestures; a dot grid shows the pan.
const frameClass = cn(
  'relative box-border h-[240px] w-full touch-none overflow-clip rounded-10 select-none',
  'cursor-grab border border-border-primary-light bg-bg-light-primary active:cursor-grabbing',
  'bg-[radial-gradient(var(--color-border-primary-light)_1px,transparent_1px)] bg-size-[16px_16px]',
  focusRingClasses,
);
const worldClass = 'absolute top-0 left-0';
const nodeClass = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  focusRingClasses,
  'absolute h-[48px] w-[120px] min-w-0 justify-center px-12 py-8 text-sm font-medium text-text-primary',
);
const toolbarClass = 'absolute start-8 bottom-8 flex items-center gap-4';
const iconButtonClass = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: true,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'bg-bg-surface-1',
);
const textButtonClass = cn(
  buttonBaseRecipe({
    size: 'small',
    iconOnly: false,
    fullWidth: false,
    loading: false,
    hasNonTextEnd: false,
  }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'bg-bg-surface-1',
);
const zoomClass = 'min-w-40 text-center font-mono text-xs text-text-secondary';
const logClass = 'text-xs text-text-secondary';

/** Drag the empty board or scroll to pan. Hold Ctrl or ⌘ while you scroll to zoom at the pointer. Focus the board and press +, - or 0. Fit shows every node above the toolbar, and Tab to Billing pans just far enough to show it. The last reason changes with each move. */
export const Basic: StoryFn<typeof meta> = () => {
  const [reason, setReason] = useState<ViewportReason | null>(null);
  const handleViewportChange = (_viewport: Viewport, details: ChangeDetails<ViewportReason>) => {
    setReason(details.reason);
  };
  return (
    <Board.Root
      onViewportChange={handleViewportChange}
      className={rootClass}
      data-testid='viewport-board'
    >
      <div className='relative'>
        <Board.Frame aria-label='Service map' className={frameClass}>
          <Board.World className={worldClass}>
            {NODES.map(node => (
              <Board.Node key={node.value} value={node.value} className={nodeClass}>
                {node.label}
              </Board.Node>
            ))}
          </Board.World>
        </Board.Frame>
        <div className={toolbarClass}>
          <Board.ZoomOut className={iconButtonClass}>−</Board.ZoomOut>
          <Board.Zoom className={zoomClass} />
          <Board.ZoomIn className={iconButtonClass}>+</Board.ZoomIn>
          <Board.Fit className={textButtonClass}>Fit</Board.Fit>
          <Board.Reset className={textButtonClass}>Reset</Board.Reset>
        </div>
      </div>
      <p className={logClass}>Last change: {reason ?? 'none'}</p>
    </Board.Root>
  );
};
