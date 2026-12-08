import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import {
  createRovingFocus,
  definePrimitive,
  nearestInDirection,
  type RovingFocusMoveContext,
  slotProps,
  spatialMove,
} from '@wallarm-org/behaviors';
import { createParts } from '@wallarm-org/behaviors/react';
import { cardRecipe, cn } from '../../../../recipes';

// The primitive of the "spatialMove" page, as the page writes it: a dashboard of cards in rows
// that wrap at different widths. Arrows go to the nearest card on screen, Enter or a click pins.

interface DashboardState {
  /** The key of the card that holds the tab stop. */
  focused: string | null;
  /** The pinned cards. */
  pinned: string[];
}

type Move = (event: KeyboardEvent, context: RovingFocusMoveContext) => string | undefined;

// The same dashboard with either move, so both examples share the slots the page shows.
const dashboardWith = (name: string, move: Move) =>
  definePrimitive({
    name,
    state: (): DashboardState => ({ focused: null, pinned: [] }),
    api: ctx => ({
      roving: createRovingFocus(ctx, { key: 'focused', move }),
    }),
    slots: {
      root: { role: 'group' },
      card: {
        role: 'button',
        focus: 'roving',
        props: slotProps<{ value: string }>({ value: true }),
        attrs: (state, view) => ({
          type: 'button',
          'aria-pressed': state.pinned.includes(String(view.key)),
          tabIndex: view.api.roving.tabIndex(state.focused, String(view.key)),
        }),
        press: ctx => {
          const key = String(ctx.key);
          const { pinned } = ctx.store.get();
          ctx.store.set({
            pinned: pinned.includes(key) ? pinned.filter(k => k !== key) : [...pinned, key],
          });
        },
        on: {
          keydown: (event, ctx) => {
            ctx.api.roving.keydown(event);
          },
        },
        bind: (el, ctx) => ctx.api.roving.register(String(ctx.key), el, { disabled: false }),
      },
    },
  });

// The "Items of different sizes" move: nearestInDirection on the gaps between the boxes, so a card
// that touches the focused one's edge counts as straight ahead, however wide it is.
const gap = (start: number, end: number, from: number, to: number) =>
  from >= end ? from - end : to <= start ? to - start : 0;

const directions: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

const byGaps: Move = (event, { from, items }) => {
  if (event.ctrlKey || event.metaKey) return undefined;
  if (event.key === 'Home' || event.key === 'End') {
    return items.at(event.key === 'Home' ? 0 : -1)?.key;
  }
  const direction = directions[event.key];
  if (!direction) return undefined;
  const box = from.el.getBoundingClientRect();
  const cards = items
    .filter(item => item.key !== from.key)
    .map(({ key, el }) => {
      const rect = el.getBoundingClientRect();
      const x = gap(box.left, box.right, rect.left, rect.right);
      const y = gap(box.top, box.bottom, rect.top, rect.bottom);
      return { key, rect: { left: x, right: x, top: y, bottom: y } };
    });
  const here = { left: 0, right: 0, top: 0, bottom: 0 };
  return nearestInDirection(here, cards, direction) ?? from.key;
};

const Dashboard = createParts(dashboardWith('dashboard', spatialMove()), {
  root: 'div',
  card: 'button',
});
const GapDashboard = createParts(dashboardWith('gap-dashboard', byGaps), {
  root: 'div',
  card: 'button',
});

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/spatialMove',
  component: Dashboard.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Dashboard.Root>;

export default meta;

// Cards look like an interactive DS Card; a pinned one gets the brand border.
const board = 'flex w-[560px] max-w-full flex-wrap gap-12';
const card = cn(
  cardRecipe({ color: 'primary', interactive: true, disabled: false }),
  'h-[136px] min-w-0 justify-between gap-4 px-16 py-12 text-start',
  'aria-pressed:border-border-brand',
);
const title = 'text-xs text-text-secondary';
const figure = 'text-lg font-medium text-text-primary';

const CARDS = [
  { value: 'attacks', label: 'Attacks', figure: '12,408', size: 'w-[260px]' },
  { value: 'blocked', label: 'Blocked IPs', figure: '318', size: 'w-[140px]' },
  { value: 'incidents', label: 'Incidents', figure: '7', size: 'w-[120px]' },
  { value: 'endpoints', label: 'API endpoints', figure: '1,024', size: 'w-[260px]' },
  { value: 'countries', label: 'Hits by country', figure: '64', size: 'w-[260px]' },
  { value: 'rules', label: 'Top rules', figure: '22', size: 'w-[120px]' },
  { value: 'latency', label: 'Latency', figure: '41 ms', size: 'w-[280px]' },
  { value: 'nodes', label: 'Nodes', figure: '5', size: 'w-[120px]' },
];

/** Tab to Attacks and press Down: focus lands on API endpoints, the card below it, not on Blocked IPs, the next card in the document. Press Right for Hits by country, then Down: Nodes is closer to straight below than Latency. Home and End go to the first and last card. Click a card, or press Enter, to pin it. */
export const Board: StoryFn<typeof meta> = () => (
  <Dashboard.Root aria-label='Dashboard' className={board} data-testid='spatial-board'>
    {CARDS.map(item => (
      <Dashboard.Card key={item.value} value={item.value} className={cn(card, item.size)}>
        <span className={title}>{item.label}</span>
        <span className={figure}>{item.figure}</span>
      </Dashboard.Card>
    ))}
  </Dashboard.Root>
);

/** The same cards with a move built on the gaps between them. Tab to Attacks, then press Down and Right to reach Hits by country. Press Right again: focus stays, since no card lies to its right on that row. Press Down: Latency and Nodes both touch its bottom edge, and Latency, first in the document, wins. */
export const Gaps: StoryFn<typeof meta> = () => (
  <GapDashboard.Root aria-label='Dashboard' className={board} data-testid='spatial-gaps'>
    {CARDS.map(item => (
      <GapDashboard.Card key={item.value} value={item.value} className={cn(card, item.size)}>
        <span className={title}>{item.label}</span>
        <span className={figure}>{item.figure}</span>
      </GapDashboard.Card>
    ))}
  </GapDashboard.Root>
);
