import { useRef, useState } from 'react';

import { announce, type ListData } from '@wallarm-org/behaviors';
import {
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxRoot,
  ListItems,
  useAction,
  useShortcut,
  useShortcutHint,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  kbdRecipe,
  menuItemRecipe,
  menuPanelClasses,
} from '../../../recipes';

const meta = {
  title: 'Behaviors/Guides/Examples/ReactAdapter',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const button = cn(
  buttonBaseRecipe({ size: 'medium', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
  'data-[pending]:cursor-wait data-[pending]:opacity-60',
);
const column = 'flex flex-col items-start gap-12';
const row = 'flex items-center gap-8';
const note = 'font-mono text-xs text-text-secondary';
const secondary = cn(
  buttonBaseRecipe({ size: 'medium', iconOnly: false, hasNonTextEnd: false, fullWidth: false }),
  buttonRecipe({ variant: 'secondary', color: 'neutral' }),
);
const hintNote = 'text-sm text-text-secondary';
// `ListItems` styles the items only: the group labels get the DS menu label's classes here.
const list = cn(
  menuPanelClasses,
  'w-240 shadow-none',
  '[&_[data-slot=listbox-group-label]]:px-8 [&_[data-slot=listbox-group-label]]:pt-8 [&_[data-slot=listbox-group-label]]:pb-2',
  '[&_[data-slot=listbox-group-label]]:text-xs [&_[data-slot=listbox-group-label]]:font-medium [&_[data-slot=listbox-group-label]]:text-text-secondary',
);
const item = cn(
  menuItemRecipe({ variant: 'default', inset: false }),
  'data-[state=checked]:bg-states-primary-active',
);

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Press Save: it dims and reads `aria-busy` for a second, and presses meanwhile do nothing. Then the count goes up by one. Press Publish: it fails, and the line shows `Server is offline` until the next press. */
export const Action: StoryFn<typeof meta> = () => {
  const [saves, setSaves] = useState(0);
  const handleSave = async () => {
    await wait(1000);
    setSaves(count => count + 1);
  };
  const handlePublish = async () => {
    await wait(500);
    throw new Error('Server is offline');
  };
  const save = useAction(handleSave);
  const publish = useAction(handlePublish);
  const failure = publish.error instanceof Error ? publish.error.message : 'none';

  return (
    <div data-testid='use-action' className={column}>
      <div className={row}>
        <button type='button' className={button} data-testid='save' {...save.props}>
          {save.pending ? 'Saving…' : 'Save'}
        </button>
        <button type='button' className={button} data-testid='publish' {...publish.props}>
          {publish.pending ? 'Publishing…' : 'Publish'}
        </button>
      </div>
      <span className={note} data-testid='use-action-state'>
        saves: {saves} · publish error: {failure}
      </span>
    </div>
  );
};

const REGIONS: ListData = [
  { type: 'group', label: 'Europe', items: ['Amsterdam', 'Frankfurt'] },
  {
    type: 'group',
    label: 'Asia',
    items: ['Singapore', { value: 'Tokyo', label: 'Tokyo', disabled: true }],
  },
];
const parts = { Item: ListboxItem, Group: ListboxGroup, GroupLabel: ListboxGroupLabel };
const regionProps = () => ({ className: item });

/** The options come from a `ListData` array. Press Tab to focus Amsterdam, then Down Arrow: focus moves through Frankfurt to Singapore and stops there, since Tokyo is disabled. Press Space to select Singapore. */
export const DataItems: StoryFn<typeof meta> = () => (
  <ListboxRoot data-testid='list-items' aria-label='Region' className={list}>
    <ListItems items={REGIONS} parts={parts} itemProps={regionProps} />
  </ListboxRoot>
);

/** Press Shift+R anywhere outside a text field: the count goes up and a screen reader hears "Rules refreshed". The button does the same. */
export const Shortcut: StoryFn<typeof meta> = () => {
  const [count, setCount] = useState(0);
  // The shortcut belongs to the layer this element is in: the page here, a dialog inside one.
  const root = useRef<HTMLDivElement>(null);
  const hint = useShortcutHint('shift+r');
  const refresh = () => {
    setCount(previous => previous + 1);
    announce('Rules refreshed');
  };
  useShortcut('shift+r', refresh, {
    layer: root,
    description: 'Refresh rules',
    owner: 'react-adapter-shortcut',
  });

  return (
    <div ref={root} className={column} data-testid='shortcut'>
      <button
        type='button'
        className={secondary}
        aria-keyshortcuts={hint.ariaKeyshortcuts}
        onClick={refresh}
      >
        Refresh rules <kbd className={kbdRecipe({ size: 'small' })}>{hint.text}</kbd>
      </button>
      <p className={hintNote} data-testid='shortcut--count'>
        Refreshed {count} {count === 1 ? 'time' : 'times'}
      </p>
    </div>
  );
};
