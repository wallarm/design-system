import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  SortableList,
  type SortableListChangeDetails,
  SortableListHandle,
  SortableListItem,
} from './index';

const meta = {
  title: 'Behaviors/Agent-built/SortableList',
  component: SortableList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A list people reorder, built on `createReorder` the way UI SDK builds its sortable lists. An agent with no prior context built it from the shipped `@wallarm-org/behaviors` docs and the DS recipes: a `sortableList` primitive owns the order, roving focus keeps one tab stop, and screen readers hear each pickup, step and drop. With the keyboard, Space or Enter picks the focused item up, the arrows, Home and End move it, Space or Enter drops it, and Escape or Tab puts it back. A press anywhere on a row drags it once the pointer travels a few pixels, as in UI SDK, and the handle is the grip that shows it: the row rides the pointer (`--drag-x` / `--drag-y`) while the others make room, and Escape mid-drag puts it back. While an item moves the list shows a draft order; `onValueChange` hears the new order once, on drop. With `preview` a copy floats above the page, the row stays as a dashed slot, and a scrolling list scrolls near its edges. In an uncontrolled list the root renders its children in state order.',
      },
    },
  },
} satisfies Meta<typeof SortableList>;

export default meta;

const RULES = [
  { id: 'allowlist', label: 'Allowlist trusted IPs' },
  { id: 'rate', label: 'Rate limit login' },
  { id: 'sqli', label: 'Block SQL injection' },
  { id: 'xss', label: 'Block cross-site scripting' },
  { id: 'deny', label: 'Deny by default' },
];
const LABELS = Object.fromEntries(RULES.map(rule => [rule.id, rule.label]));

/** Rule priority: the order outside the list is the order the rules run in. */
export const Basic: StoryFn<typeof meta> = () => {
  const [order, setOrder] = useState(RULES.map(rule => rule.id));
  const [last, setLast] = useState('');
  const handleValueChange = (next: string[], details: SortableListChangeDetails) => {
    setOrder(next);
    setLast(`${details.item ?? ''} by ${details.reason}`);
  };
  return (
    <div className='flex w-320 flex-col gap-12'>
      <SortableList
        aria-label='Rule priority'
        value={order}
        onValueChange={handleValueChange}
        data-testid='sortable-list'
      >
        {order.map(id => (
          <SortableListItem key={id} value={id}>
            <SortableListHandle />
            {LABELS[id]}
          </SortableListItem>
        ))}
      </SortableList>
      <p className='text-sm text-text-secondary' data-testid='sortable-list--value'>
        Runs: {order.map(id => LABELS[id]).join(' → ')}
        {last && ` (moved ${last})`}
      </p>
    </div>
  );
};

/** Uncontrolled: `defaultValue` sets the order and the list reorders the items it was given. */
export const Uncontrolled: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <SortableList
      aria-label='Rule priority'
      defaultValue={['deny', 'sqli', 'allowlist', 'rate', 'xss']}
      data-testid='sortable-list'
    >
      {RULES.map(rule => (
        <SortableListItem key={rule.id} value={rule.id}>
          <SortableListHandle />
          {rule.label}
        </SortableListItem>
      ))}
    </SortableList>
  </div>
);

/** Disabled: focus still moves, Space picks nothing up and the handles do not drag. */
export const Disabled: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <SortableList
      aria-label='Rule priority'
      defaultValue={RULES.map(rule => rule.id)}
      disabled
      data-testid='sortable-list'
    >
      {RULES.map(rule => (
        <SortableListItem key={rule.id} value={rule.id}>
          <SortableListHandle />
          {rule.label}
        </SortableListItem>
      ))}
    </SortableList>
  </div>
);

/** No handles: rows still drag from anywhere, and with the keyboard you focus one, press Space, move it with the arrows and press Space to drop it. */
export const NoHandles: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <SortableList
      aria-label='Rule priority'
      defaultValue={RULES.map(rule => rule.id)}
      data-testid='sortable-list'
    >
      {RULES.map(rule => (
        <SortableListItem key={rule.id} value={rule.id}>
          {rule.label}
        </SortableListItem>
      ))}
    </SortableList>
  </div>
);

const TRACKS = Array.from({ length: 16 }, (_, i) => `Track ${String(i + 1).padStart(2, '0')}`);

/**
 * Drag preview: in a list that scrolls, a copy of the row floats above the page so the list never
 * clips it, the row stays as the dashed slot it would drop into, and holding the copy near the
 * list's top or bottom edge scrolls it.
 */
export const DragPreview: StoryFn<typeof meta> = () => (
  <div className='w-320'>
    <SortableList
      aria-label='Queue'
      defaultValue={TRACKS}
      preview
      className='max-h-240 overflow-y-auto'
      data-testid='sortable-list'
    >
      {TRACKS.map(track => (
        <SortableListItem key={track} value={track}>
          <SortableListHandle />
          {track}
        </SortableListItem>
      ))}
    </SortableList>
  </div>
);
