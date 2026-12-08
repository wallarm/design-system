import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import type { PositionOptions } from '@wallarm-org/behaviors';
import {
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuItemGroup,
  MenuItemGroupLabel,
  MenuItemIndicator,
  MenuPositioner,
  MenuRadioItem,
  MenuRadioItemGroup,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
  MenuTriggerItem,
  Portal,
} from '@wallarm-org/behaviors/react';
import { Check, ChevronRight } from '../../icons';
import {
  buttonBaseRecipe,
  buttonRecipe,
  cn,
  focusRingClasses,
  kbdRecipe,
  menuGroupLabelRecipe,
  menuItemIndicatorClasses,
  menuItemRecipe,
  menuPanelClasses,
  separatorRecipe,
} from '../../recipes';

const meta = {
  title: 'Behaviors/Primitives/Menu',
  component: MenuRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof MenuRoot>;

export default meta;

// The DS DropdownMenu look from its recipes: an outline neutral Button, the menu panel, its rows,
// labels and indicator. The DS opens the root menu at bottom-start, 4px below the trigger.
const positioning: PositionOptions = { placement: 'bottom-start', gutter: 4 };
const trigger = cn(
  buttonBaseRecipe({ size: 'large', fullWidth: false }),
  buttonRecipe({ variant: 'outline', color: 'neutral' }),
);
const panel = cn(menuPanelClasses, 'max-h-(--available-height) origin-(--transform-origin)');
// A submenu always opens right-start at its row with no gap; the DS shifts it 9px up (padding and
// border) so its first row lines up with the row that opened it.
const subPositioning: PositionOptions = { offset: { crossAxis: -9 } };
const item = menuItemRecipe({ variant: 'default' });
const dangerItem = menuItemRecipe({ variant: 'destructive' });
// DropdownMenuRadioItem's selected fill (no recipe yet).
const radioItem = cn(item, 'data-[state=checked]:bg-states-primary-active');
const label = menuGroupLabelRecipe({});
// DS checkbox rows sit straight in the panel, 1px apart; a group keeps that gap.
const group = 'flex flex-col gap-1';
// The DS radio label sits outside its group, 1px above it.
const radioLabel = cn(label, 'mb-1');
// DropdownMenuSeparator: a 1px line, 4px above and below, inset 8px.
const separator = cn(separatorRecipe({ orientation: 'horizontal', spacing: 4 }), 'mx-8 w-auto');
// DropdownMenuShortcut and DropdownMenuTriggerItem's chevron, on the end side.
const shortcut = 'ms-auto self-start ps-8';
const kbdGroup = 'inline-flex items-center gap-1';
const chevron = 'ms-auto flex ps-8 rtl:-scale-x-100';
const kbd = kbdRecipe({ size: 'small' });
const area = cn(
  focusRingClasses,
  'flex h-192 w-300 items-center justify-center rounded-8 border border-dashed border-border-primary text-sm text-text-primary',
);
const note = 'text-sm text-text-secondary';

/** Click Open, or focus it and press Enter: the menu opens with Profile highlighted. Down Arrow skips the disabled API, and Enter on Billing closes the menu and prints it. With the menu open, ⌘B (Ctrl+B elsewhere) picks Billing too. */
export const Basic: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none');

  const handleSelect = (value: string) => setLast(value);

  return (
    <div className='flex flex-col items-start gap-12'>
      <MenuRoot data-testid='menu' positioning={positioning} onSelect={handleSelect}>
        <MenuTrigger className={trigger}>Open</MenuTrigger>
        <Portal>
          <MenuPositioner>
            <MenuContent className={panel}>
              <MenuItemGroup>
                <MenuItemGroupLabel className={label}>My Account</MenuItemGroupLabel>
                <MenuItem value='profile' shortcut='mod+p' className={item}>
                  Profile
                  <span className={shortcut}>
                    <span className={kbdGroup}>
                      <kbd className={kbd}>⌘</kbd>
                      <kbd className={kbd}>P</kbd>
                    </span>
                  </span>
                </MenuItem>
                <MenuItem value='billing' shortcut='mod+b' className={item}>
                  Billing
                  <span className={shortcut}>
                    <span className={kbdGroup}>
                      <kbd className={kbd}>⌘</kbd>
                      <kbd className={kbd}>B</kbd>
                    </span>
                  </span>
                </MenuItem>
                <MenuItem value='api' disabled className={item}>
                  API
                </MenuItem>
              </MenuItemGroup>
              <MenuSeparator className={separator} />
              <MenuItem value='logout' className={dangerItem}>
                Log out
              </MenuItem>
            </MenuContent>
          </MenuPositioner>
        </Portal>
      </MenuRoot>
      <p data-testid='menu-last' className={note}>
        Last action: {last}
      </p>
    </div>
  );
};

/** Hover Invite users, or highlight it and press Right Arrow: its submenu opens beside it. Left Arrow or Escape closes only the submenu. Choosing Email closes both menus. */
export const Submenu: StoryFn<typeof meta> = () => (
  <MenuRoot data-testid='menu' positioning={positioning}>
    <MenuTrigger className={trigger}>Team</MenuTrigger>
    <Portal>
      <MenuPositioner>
        <MenuContent className={panel}>
          <MenuItem value='members' className={item}>
            Members
          </MenuItem>
          <MenuRoot positioning={subPositioning}>
            <MenuTriggerItem className={item}>
              Invite users
              <span className={chevron}>
                <ChevronRight />
              </span>
            </MenuTriggerItem>
            <Portal>
              <MenuPositioner>
                <MenuContent className={panel}>
                  <MenuItem value='email' className={item}>
                    Email
                  </MenuItem>
                  <MenuItem value='message' className={item}>
                    Message
                  </MenuItem>
                </MenuContent>
              </MenuPositioner>
            </Portal>
          </MenuRoot>
          <MenuItem value='roles' className={item}>
            Roles
          </MenuItem>
        </MenuContent>
      </MenuPositioner>
    </Portal>
  </MenuRoot>
);

/** Open Text style and click Italic: its check appears and the menu stays open. Strikethrough is disabled. Close and reopen the menu: the checks are kept. */
export const CheckboxItems: StoryFn<typeof meta> = () => (
  <MenuRoot data-testid='menu' positioning={positioning}>
    <MenuTrigger className={trigger}>Text style</MenuTrigger>
    <Portal>
      <MenuPositioner>
        <MenuContent className={panel}>
          <MenuItemGroup className={group}>
            <MenuItemGroupLabel className={label}>Text style</MenuItemGroupLabel>
            <MenuCheckboxItem value='bold' defaultChecked className={item}>
              Bold
              <MenuItemIndicator className={menuItemIndicatorClasses}>
                <Check />
              </MenuItemIndicator>
            </MenuCheckboxItem>
            <MenuCheckboxItem value='italic' className={item}>
              Italic
              <MenuItemIndicator className={menuItemIndicatorClasses}>
                <Check />
              </MenuItemIndicator>
            </MenuCheckboxItem>
            <MenuCheckboxItem value='underline' defaultChecked className={item}>
              Underline
              <MenuItemIndicator className={menuItemIndicatorClasses}>
                <Check />
              </MenuItemIndicator>
            </MenuCheckboxItem>
            <MenuCheckboxItem value='strikethrough' disabled className={item}>
              Strikethrough
              <MenuItemIndicator className={menuItemIndicatorClasses}>
                <Check />
              </MenuItemIndicator>
            </MenuCheckboxItem>
          </MenuItemGroup>
        </MenuContent>
      </MenuPositioner>
    </Portal>
  </MenuRoot>
);

/** Open View mode and choose Grid: the check moves to Grid, the menu stays open and the text below updates. Compact is disabled. */
export const RadioGroup: StoryFn<typeof meta> = () => {
  const [view, setView] = useState('list');

  const handleViewChange = (value: string) => setView(value);

  return (
    <div className='flex flex-col items-start gap-12'>
      <MenuRoot data-testid='menu' positioning={positioning}>
        <MenuTrigger className={trigger}>View mode</MenuTrigger>
        <Portal>
          <MenuPositioner>
            <MenuContent className={panel}>
              <MenuRadioItemGroup value={view} onValueChange={handleViewChange}>
                <MenuItemGroupLabel className={radioLabel}>View mode</MenuItemGroupLabel>
                <MenuRadioItem value='list' className={radioItem}>
                  List
                  <MenuItemIndicator className={menuItemIndicatorClasses}>
                    <Check />
                  </MenuItemIndicator>
                </MenuRadioItem>
                <MenuRadioItem value='grid' className={radioItem}>
                  Grid
                  <MenuItemIndicator className={menuItemIndicatorClasses}>
                    <Check />
                  </MenuItemIndicator>
                </MenuRadioItem>
                <MenuRadioItem value='compact' disabled className={radioItem}>
                  Compact
                  <MenuItemIndicator className={menuItemIndicatorClasses}>
                    <Check />
                  </MenuItemIndicator>
                </MenuRadioItem>
              </MenuRadioItemGroup>
            </MenuContent>
          </MenuPositioner>
        </Portal>
      </MenuRoot>
      <p data-testid='menu-view' className={note}>
        View: {view}
      </p>
    </div>
  );
};

/** Right-click the area: the menu opens with its corner at the pointer. Or focus the area with Tab and press Shift+F10: it opens under the area with Copy highlighted. */
export const Context: StoryFn<typeof meta> = () => (
  <MenuRoot data-testid='context-menu' positioning={positioning}>
    <MenuContextTrigger tabIndex={0} className={area}>
      Right click here
    </MenuContextTrigger>
    <Portal>
      <MenuPositioner>
        <MenuContent className={panel}>
          <MenuItem value='copy' className={item}>
            Copy
          </MenuItem>
          <MenuItem value='paste' className={item}>
            Paste
          </MenuItem>
        </MenuContent>
      </MenuPositioner>
    </Portal>
  </MenuRoot>
);

const ROWS = ['api-gateway', 'billing', 'search'];
const pendingItem = cn(item, 'data-pending:cursor-progress data-pending:opacity-60');

/** One menu for every row: each `⋯` trigger has a `value` and a `payload`, and the menu says which row it acts on. Open it on api-gateway, then press billing's `⋯`: the menu moves there without closing. Archive waits 1.5s: the item goes pending (`data-pending`, `aria-busy`), the menu stays open, then closes. */
export const RowActions: StoryFn<typeof meta> = () => {
  const [row, setRow] = useState<unknown>();
  const [done, setDone] = useState('none');

  const handlePayloadChange = (payload: unknown) => setRow(payload);
  const handleAction = (value: string) =>
    new Promise<void>(resolve => setTimeout(resolve, 1500)).then(() =>
      setDone(`${value} ${String(row)}`),
    );

  return (
    <div className='flex flex-col items-start gap-12'>
      <MenuRoot
        data-testid='row-menu'
        positioning={positioning}
        onPayloadChange={handlePayloadChange}
        onAction={handleAction}
      >
        <div className='flex gap-24'>
          {ROWS.map(name => (
            <div key={name} className='flex items-center gap-8'>
              <span className={note}>{name}</span>
              <MenuTrigger
                value={name}
                payload={name}
                className={trigger}
                aria-label={`${name} actions`}
              >
                ⋯
              </MenuTrigger>
            </div>
          ))}
        </div>
        <Portal>
          <MenuPositioner>
            <MenuContent className={panel}>
              <MenuItemGroup>
                <MenuItemGroupLabel className={label}>{String(row ?? '')}</MenuItemGroupLabel>
                <MenuItem value='archive' className={pendingItem}>
                  Archive
                </MenuItem>
                <MenuItem value='rename' className={item}>
                  Rename
                </MenuItem>
              </MenuItemGroup>
            </MenuContent>
          </MenuPositioner>
        </Portal>
      </MenuRoot>
      <p data-testid='row-menu-last' className={note}>
        Last action: {done}
      </p>
    </div>
  );
};
