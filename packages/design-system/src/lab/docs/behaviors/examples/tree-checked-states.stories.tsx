import { type MouseEvent, useState } from 'react';

import {
  type ChangeDetails,
  createChange,
  createTreeCollection,
  definePrimitive,
  slotProps,
  type TreeCheckedState,
  type TreeCheckStrategy,
  toggleTreeChecked,
  treeCheckedStates,
} from '@wallarm-org/behaviors';
import { createParts, ToggleGroupItem, ToggleGroupRoot } from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, Minus, X } from '../../../../icons';
import {
  badgeRecipe,
  checkboxClasses,
  cn,
  segmentedControlItemClasses,
  segmentedControlRecipe,
  tagRecipe,
} from '../../../../recipes';

// The primitive of the "treeCheckedStates" page, as the page writes it: a permissions tree whose
// checked value lives in state, toggled with `toggleTreeChecked` and read with `treeCheckedStates`.

const PERMISSIONS = createTreeCollection([
  { key: 'pages', parent: null },
  { key: 'pages.view', parent: 'pages' },
  { key: 'pages.edit', parent: 'pages' },
  { key: 'pages.publish', parent: 'pages' },
  { key: 'users', parent: null },
  { key: 'users.invite', parent: 'users' },
  { key: 'users.remove', parent: 'users' },
  { key: 'billing', parent: null },
  { key: 'billing.invoices', parent: 'billing' },
  { key: 'billing.plan', parent: 'billing' },
]);

const LABELS: Record<string, string> = {
  pages: 'Pages',
  'pages.view': 'View pages',
  'pages.edit': 'Edit pages',
  'pages.publish': 'Publish pages',
  users: 'Users',
  'users.invite': 'Invite users',
  'users.remove': 'Remove users',
  billing: 'Billing',
  'billing.invoices': 'View invoices',
  'billing.plan': 'Change plan',
};

interface PermissionsOptions {
  checked?: string[];
  defaultChecked?: string[];
  onCheckedChange?: (checked: string[], details: ChangeDetails) => void;
  /** Which keys the value lists. Defaults to `"leaf"`. */
  strategy?: TreeCheckStrategy;
  /** Permissions nobody can change. */
  locked?: string[];
}

interface PermissionsState {
  /** The checked keys, as `strategy` reports them. */
  checked: string[];
  strategy: TreeCheckStrategy;
}

const permissions = definePrimitive({
  name: 'permissions',
  state: (options: PermissionsOptions): PermissionsState => ({
    checked: options.checked ?? options.defaultChecked ?? [],
    strategy: options.strategy ?? 'leaf',
  }),
  sync: options => ({ strategy: options.strategy ?? 'leaf' }),
  controlled: ['checked'],
  options: { checked: 'list', strategy: 'string', locked: 'list' },
  api: ctx => {
    const tree = PERMISSIONS;
    const isLocked = (key: string) => ctx.options().locked?.includes(key) ?? false;
    // One pass over the tree per checked value, shared by every box.
    let states: {
      checked: string[];
      strategy: TreeCheckStrategy;
      read: ReturnType<typeof treeCheckedStates>;
    } = { checked: [], strategy: 'leaf', read: treeCheckedStates(tree, []) };
    const checkedOf = (state: PermissionsState, key: string): TreeCheckedState => {
      if (states.checked !== state.checked || states.strategy !== state.strategy) {
        states = {
          checked: state.checked,
          strategy: state.strategy,
          read: treeCheckedStates(tree, state.checked, state.strategy),
        };
      }
      return states.read(key);
    };
    const change = createChange(ctx);
    // Calls `onCheckedChange`, and writes the store unless a parent controls `checked`.
    const toggle = (key: string, event: Event | undefined) => {
      const { checked, strategy } = ctx.store.get();
      const next = toggleTreeChecked(tree, checked, key, {
        strategy,
        checkable: node => !isLocked(node),
      });
      change('checked', next, { reason: 'item-press', event });
    };
    return { tree, isLocked, checkedOf, toggle };
  },
  slots: {
    root: { role: 'group' },
    box: {
      role: 'checkbox',
      focus: 'tab-stop',
      props: slotProps<{ value: string }>({ value: true }),
      attrs: (state, { api, key }) => {
        const checked = api.checkedOf(state, String(key));
        return {
          type: 'button',
          'aria-checked': checked === 'indeterminate' ? 'mixed' : String(checked),
          'aria-disabled': api.isLocked(String(key)) || undefined,
          'data-state':
            checked === 'indeterminate' ? 'indeterminate' : checked ? 'checked' : 'unchecked',
        };
      },
      press: ({ api, key }, event) => api.toggle(String(key), event),
    },
  },
});

const Permissions = createParts(permissions, { root: 'div', box: 'button' });

const meta = {
  title: 'Behaviors/Examples/Behaviors/Trees/treeCheckedStates',
  component: Permissions.Root,
  tags: ['!dev', '!autodocs'],
} satisfies Meta<typeof Permissions.Root>;

export default meta;

// The DS Checkbox look: `checkboxClasses` draws the box from `data-state`, and the box shows the
// icon that matches it. A locked box is dimmed. Rows indent 24px per level.
const stack = 'flex flex-col items-start gap-12';
const list = 'flex w-320 flex-col gap-8 font-sans';
const line = 'flex items-center gap-8';
const row = 'flex cursor-pointer items-center gap-8 text-sm text-text-primary';
const indent = ['', 'ps-24'];
const branchText = 'font-medium';
const box = cn(
  checkboxClasses,
  'group/check my-0 cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-focus-primary data-[state=checked]:focus-visible:ring-focus-brand data-[state=indeterminate]:focus-visible:ring-focus-brand',
  'aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
);
const checkIcon = 'group-not-data-[state=checked]/check:hidden';
const minusIcon = 'group-not-data-[state=indeterminate]/check:hidden';
const hint = 'text-xs text-text-secondary';
const note = 'text-sm text-text-secondary';
const picker = segmentedControlRecipe({ fullWidth: false });
const strategyItem = cn(
  segmentedControlItemClasses,
  // The DS indicator's pill (`segmentedControlIndicatorClasses`), on the pressed item itself.
  'data-[state=on]:bg-bg-surface-3 data-[state=on]:text-text-primary data-[state=on]:shadow-sm',
);

// A removable chip: the DS Tag look, with its close button.
const chips = 'flex min-h-20 flex-wrap gap-8';
const chip = cn(
  tagRecipe({ disabled: false }),
  badgeRecipe({
    color: 'slate',
    type: 'secondary',
    textVariant: 'default',
    muted: false,
    size: 'medium',
  }),
  'cursor-default gap-4',
);
const chipClose =
  'inline-flex cursor-pointer items-center rounded-4 outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';

const LOCKED = ['pages.view'];
const checkable = (key: string) => !LOCKED.includes(key);
const STRATEGIES: TreeCheckStrategy[] = ['leaf', 'trunk', 'branch', 'independent'];

/** Check Pages to grant every page permission, then press it again: Edit pages and Publish pages clear, but View pages is locked on, so Pages turns mixed. Check Invite users: Users turns mixed. Tab moves between the boxes and Space checks one. */
export const Access: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState<string[]>(['pages.view']);
  const handleCheckedChange = (next: string[]) => setChecked(next);
  return (
    <div data-testid='tree-checked-access' className={stack}>
      <Permissions.Root
        aria-label='Editor permissions'
        locked={LOCKED}
        checked={checked}
        onCheckedChange={handleCheckedChange}
        className={list}
      >
        {PERMISSIONS.keys().map(key => (
          <div key={key} className={cn(line, indent[PERMISSIONS.level(key) - 1])}>
            <label className={row}>
              <Permissions.Box
                value={key}
                aria-describedby={LOCKED.includes(key) ? `access-hint-${key}` : undefined}
                className={box}
              >
                <Check className={checkIcon} />
                <Minus className={minusIcon} />
              </Permissions.Box>
              <span className={cn(PERMISSIONS.isBranch(key) && branchText)}>{LABELS[key]}</span>
            </label>
            {LOCKED.includes(key) && (
              <span id={`access-hint-${key}`} className={hint}>
                Every editor needs it
              </span>
            )}
          </div>
        ))}
      </Permissions.Root>
      <output className={note}>checked: {JSON.stringify(checked)}</output>
    </div>
  );
};

/** Pick Trunk, then check Users: the value is ["pages.view","users"]. Pick Branch and check Billing: every fully checked node is listed. Pick Independent and press Billing: only the billing key comes and goes, and its permissions stay as they are. Each pick keeps the value, and the next press reports it in the new strategy. View pages is locked here too. */
export const Strategies: StoryFn<typeof meta> = () => {
  const [strategy, setStrategy] = useState<TreeCheckStrategy>('leaf');
  const [checked, setChecked] = useState<string[]>(['pages.view']);
  const handleStrategyChange = (next: string | null) => {
    const picked = STRATEGIES.find(name => name === next);
    if (picked) setStrategy(picked);
  };
  const handleCheckedChange = (next: string[]) => setChecked(next);
  return (
    <div data-testid='tree-checked-strategies' className={stack}>
      <ToggleGroupRoot
        aria-label='Strategy'
        value={strategy}
        deselectable={false}
        onValueChange={handleStrategyChange}
        className={picker}
      >
        {STRATEGIES.map(name => (
          <ToggleGroupItem key={name} value={name} className={strategyItem}>
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroupRoot>
      <Permissions.Root
        aria-label='Editor permissions'
        locked={LOCKED}
        strategy={strategy}
        checked={checked}
        onCheckedChange={handleCheckedChange}
        className={list}
      >
        {PERMISSIONS.keys().map(key => (
          <label key={key} className={cn(row, indent[PERMISSIONS.level(key) - 1])}>
            <Permissions.Box value={key} className={box}>
              <Check className={checkIcon} />
              <Minus className={minusIcon} />
            </Permissions.Box>
            <span className={cn(PERMISSIONS.isBranch(key) && branchText)}>{LABELS[key]}</span>
          </label>
        ))}
      </Permissions.Root>
      <output className={note}>checked: {JSON.stringify(checked)}</output>
    </div>
  );
};

/** Check Edit pages and Publish pages: the chips show one Pages chip, not three. Remove the Pages chip: Edit pages and Publish pages clear, View pages stays, and focus moves to the Pages box. View pages is locked, so its chip has no remove button. Tab reaches each remove button, and Enter presses it. */
export const Summary: StoryFn<typeof meta> = () => {
  const [checked, setChecked] = useState<string[]>(['pages.view', 'users']);
  const handleCheckedChange = (next: string[]) => setChecked(next);
  // A chip's remove button is the same press as its box, so it goes through `toggleTreeChecked` too.
  const handleRemove = (event: MouseEvent<HTMLButtonElement>) => {
    const key = event.currentTarget.value;
    setChecked(toggleTreeChecked(PERMISSIONS, checked, key, { strategy: 'trunk', checkable }));
    document.querySelector<HTMLElement>(`[data-testid="tree-checked-summary--${key}"]`)?.focus();
  };
  return (
    <div data-testid='tree-checked-summary' className={stack}>
      <ul aria-label='Granted' className={chips}>
        {checked.map(key => (
          <li key={key} className={chip}>
            {LABELS[key]}
            {checkable(key) && (
              <button
                type='button'
                value={key}
                aria-label={`Remove ${LABELS[key]}`}
                onClick={handleRemove}
                className={chipClose}
              >
                <X size='sm' />
              </button>
            )}
          </li>
        ))}
      </ul>
      <Permissions.Root
        aria-label='Editor permissions'
        locked={LOCKED}
        strategy='trunk'
        checked={checked}
        onCheckedChange={handleCheckedChange}
        className={list}
      >
        {PERMISSIONS.keys().map(key => (
          <label key={key} className={cn(row, indent[PERMISSIONS.level(key) - 1])}>
            <Permissions.Box
              value={key}
              data-testid={`tree-checked-summary--${key}`}
              className={box}
            >
              <Check className={checkIcon} />
              <Minus className={minusIcon} />
            </Permissions.Box>
            <span className={cn(PERMISSIONS.isBranch(key) && branchText)}>{LABELS[key]}</span>
          </label>
        ))}
      </Permissions.Root>
    </div>
  );
};
