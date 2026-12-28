import { useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createMove,
  createRovingFocus,
  definePrimitive,
  type MoveDraft,
  type MovePoint,
  type MoveReason,
  paintStyle,
  type SnapGuide,
  slotProps,
  spatialMove,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { cardRecipe, cn, focusRingClasses } from '../../../../recipes';

// The primitives of the "createMove" page, as the page writes them: cards on a board that a
// pointer drags and Alt with an arrow nudges, and the same board with cards that snap to each
// other's edges and show a guide while they hold.

// Every card is 120 × 56 on a 360 × 216 board, so a card's top left corner stays in 240 × 160.
const CARD = { width: 120, height: 56 };
const BOARD = { width: 360, height: 216 };
const bounds = () => ({
  minX: 0,
  minY: 0,
  maxX: BOARD.width - CARD.width,
  maxY: BOARD.height - CARD.height,
});

interface BoardOptions {
  /** Pulls a dragged card onto another card's left or top edge. */
  snap?: boolean;
  defaultPositions: Record<string, MovePoint>;
  onPositionsChange?: (
    positions: Record<string, MovePoint>,
    details: ChangeDetails<MoveReason>,
  ) => void;
}

interface BoardState {
  /** Where each card is, by key. */
  positions: Record<string, MovePoint>;
  /** The card that holds the tab stop. */
  focused: string | null;
  /** The drag in progress, or `null`. */
  moving: MoveDraft | null;
}

// How near, in pixels, another card's edge pulls the dragged one onto it.
const REACH = 8;

// The other cards' line nearest to `from` on one axis, within REACH.
function nearestLine(from: number, lines: number[]) {
  let best: number | undefined;
  for (const line of lines) {
    if (Math.abs(line - from) > REACH) continue;
    if (best === undefined || Math.abs(line - from) < Math.abs(best - from)) best = line;
  }
  return best;
}

const LABELS: Record<string, string> = {
  attacks: 'Attacks',
  rules: 'Rules',
  nodes: 'Nodes',
};

const board = definePrimitive({
  name: 'board',
  state: (options: BoardOptions): BoardState => ({
    positions: options.defaultPositions,
    focused: null,
    moving: null,
  }),
  options: { snap: 'boolean' },
  api: ctx => {
    const change = createChange(ctx);
    return {
      roving: createRovingFocus(ctx, { key: 'focused', move: spatialMove() }),
      move: createMove<BoardState>(ctx, {
        key: 'positions',
        draft: 'moving',
        set: (value, details) => change('positions', value, details),
        step: () => 8,
        bounds,
        label: key => LABELS[key],
        snap: ({ dx, dy }, { keys: [key], event }) => {
          const { positions } = ctx.store.get();
          const at = key === undefined ? undefined : positions[key];
          if (!at || !ctx.options().snap || event.altKey) return { dx, dy };
          const others = Object.entries(positions).filter(([other]) => other !== key);
          const x = nearestLine(
            at.x + dx,
            others.map(([, point]) => point.x),
          );
          const y = nearestLine(
            at.y + dy,
            others.map(([, point]) => point.y),
          );
          const guides: SnapGuide[] = [];
          if (x !== undefined) guides.push({ x1: x, y1: 0, x2: x, y2: BOARD.height });
          if (y !== undefined) guides.push({ x1: 0, y1: y, x2: BOARD.width, y2: y });
          return {
            dx: x === undefined ? dx : x - at.x,
            dy: y === undefined ? dy : y - at.y,
            guides,
          };
        },
      }),
    };
  },
  slots: {
    root: { role: 'group' },
    card: {
      focus: 'roving',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, props }) => ({
        tabIndex: api.roving.tabIndex(state.focused, props.value),
      }),
      on: {
        keydown: (event, { api, props }) => {
          if (!api.move.keydown(event, props.value)) api.roving.keydown(event);
        },
        pointerdown: (event, { el, api, props }) => api.move.pointerdown(event, props.value, el),
      },
      bind: (el, { api, props, store }) => {
        const key = props.value;
        const unregister = api.roving.register(key, el, { disabled: false });
        // The saved position, painted from the store: a commit renders nothing either.
        const unplace = paintStyle(
          el,
          () => {
            const at = store.get().positions[key] ?? { x: 0, y: 0 };
            return `left:${at.x}px;top:${at.y}px`;
          },
          store.subscribe,
        );
        // The drag offset, as `translate`, while a pointer drags the card.
        const unpaint = api.move.bindStyle(el, key);
        const flag = () => el.toggleAttribute('data-dragging', api.move.dragging(store.get(), key));
        flag();
        const unflag = store.subscribe(flag);
        return () => {
          unregister();
          unplace();
          unpaint();
          unflag();
        };
      },
    },
    guide: {
      props: slotProps<{ axis: 'x' | 'y' }>({ axis: true }),
      attrs: () => ({ 'aria-hidden': 'true' }),
      bind: (el, { props, store }) =>
        paintStyle(
          el,
          () => {
            const guide = store
              .get()
              .moving?.guides?.find(line =>
                props.axis === 'x' ? line.x1 === line.x2 : line.y1 === line.y2,
              );
            if (!guide) return 'display:none';
            return props.axis === 'x'
              ? `left:${guide.x1}px;top:0;height:${guide.y2 - guide.y1}px`
              : `top:${guide.y1}px;left:0;width:${guide.x2 - guide.x1}px`;
          },
          store.subscribe,
        ),
    },
  },
});

const Board = createParts(board, { root: 'div', card: 'div', guide: 'div' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Moving and resizing/createMove',
  component: Board.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Board.Root>;

export default meta;

const boardClass =
  'relative box-border h-[216px] w-[360px] shrink-0 rounded-10 border border-border-primary-light bg-bg-light-primary';
// A card looks like an interactive DS Card, placed on the board, lifted while dragged.
const cardClass = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  focusRingClasses,
  'absolute h-[56px] w-[120px] min-w-0 cursor-grab touch-none gap-2 px-12 py-8 select-none',
  'data-dragging:z-1 data-dragging:cursor-grabbing data-dragging:shadow-md',
);
const cardTitle = 'text-sm font-medium text-text-primary';
const cardPoint = 'font-mono text-xs text-text-secondary';
const guideClass = 'pointer-events-none absolute w-px bg-border-brand';
const guideYClass = 'pointer-events-none absolute h-px bg-border-brand';
const logClass = 'text-xs text-text-secondary';

const START: Record<string, MovePoint> = {
  attacks: { x: 16, y: 16 },
  rules: { x: 184, y: 40 },
  nodes: { x: 64, y: 136 },
};

/** Drag Attacks: it follows the pointer and lands on the 8 px grid when you let go. Escape during a drag puts it back. Tab to a card and press Alt with Right: it moves 8 px, and 80 px with Shift too. Plain arrows move focus to the nearest card. The numbers and the last reason change once per move. */
export const Basic: StoryFn<typeof meta> = () => {
  const [positions, setPositions] = useState(START);
  const [reason, setReason] = useState<MoveReason | null>(null);
  const handlePositionsChange = (
    next: Record<string, MovePoint>,
    details: ChangeDetails<MoveReason>,
  ) => {
    setPositions(next);
    setReason(details.reason);
  };
  return (
    <div className='flex flex-col gap-8'>
      <Board.Root
        aria-label='Board'
        defaultPositions={START}
        onPositionsChange={handlePositionsChange}
        className={boardClass}
        data-testid='move-board'
      >
        {Object.keys(START).map(key => (
          <Board.Card key={key} value={key} aria-label={LABELS[key]} className={cardClass}>
            <span className={cardTitle}>{LABELS[key]}</span>
            <span className={cardPoint}>
              {positions[key]?.x}, {positions[key]?.y}
            </span>
          </Board.Card>
        ))}
      </Board.Root>
      <p className={logClass}>Last change: {reason ?? 'none'}</p>
    </div>
  );
};

/** Drag Nodes to the left: within 8 px of Attacks' left edge it jumps onto that line, and a guide shows the line it holds. The top edges pull the same way. Hold Alt while you drag to place it freely. */
export const SnapGuides: StoryFn<typeof meta> = () => (
  <Board.Root
    aria-label='Board'
    snap
    defaultPositions={START}
    className={boardClass}
    data-testid='move-snap-board'
  >
    <Board.Guide axis='x' className={guideClass} />
    <Board.Guide axis='y' className={guideYClass} />
    {Object.keys(START).map(key => (
      <Board.Card key={key} value={key} aria-label={LABELS[key]} className={cardClass}>
        <span className={cardTitle}>{LABELS[key]}</span>
      </Board.Card>
    ))}
  </Board.Root>
);
