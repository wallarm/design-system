import { useState } from 'react';

import type { PositionOptions } from '@wallarm-org/behaviors';
import {
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuItem,
  MenuItemGroup,
  MenuItemGroupLabel,
  MenuItemIndicator,
  MenuItemShortcut,
  MenuPositioner,
  MenuRadioItem,
  MenuRadioItemGroup,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
  MenuTriggerItem,
  Portal,
} from '@wallarm-org/behaviors/react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { Check, ChevronDown, ChevronRight, Ellipsis } from './icons';

const meta = {
  title: 'Behaviors/Primitives/Menu',
  component: MenuRoot,
  parameters: { layout: 'centered' },
} satisfies Meta<typeof MenuRoot>;

export default meta;

// Under the trigger's start edge, 4px away. A submenu opens beside its row (`right-start`, no
// gap); shifted up by the panel's padding and border, its first row lines up with that row.
const positioning: PositionOptions = { placement: 'bottom-start', gutter: 4 };
const subPositioning: PositionOptions = { offset: { crossAxis: -5 } };

/** Click Open, or focus it and press Enter: the menu opens with Profile highlighted. Down Arrow skips the disabled API, and Enter on Billing closes the menu and prints it. With the menu open, ⌘B (Ctrl+B elsewhere) picks Billing too. */
export const Basic: StoryFn<typeof meta> = () => {
  const [last, setLast] = useState('none');

  const handleSelect = (value: string) => setLast(value);

  return (
    <>
      <MenuRoot data-testid='menu' positioning={positioning} onSelect={handleSelect}>
        <MenuTrigger>
          Open
          <ChevronDown />
        </MenuTrigger>
        <Portal>
          <MenuPositioner>
            <MenuContent>
              <MenuItemGroup>
                <MenuItemGroupLabel>My Account</MenuItemGroupLabel>
                <MenuItem value='profile' shortcut='mod+p'>
                  Profile
                  <MenuItemShortcut />
                </MenuItem>
                <MenuItem value='billing' shortcut='mod+b'>
                  Billing
                  <MenuItemShortcut />
                </MenuItem>
                <MenuItem value='api' disabled>
                  API
                </MenuItem>
              </MenuItemGroup>
              <MenuSeparator />
              <MenuItem value='logout'>Log out</MenuItem>
            </MenuContent>
          </MenuPositioner>
        </Portal>
      </MenuRoot>
      <output data-testid='menu-last'>Last action: {last}</output>
    </>
  );
};

/** Hover Invite users, or highlight it and press Right Arrow: its submenu opens beside it. Left Arrow or Escape closes only the submenu. Choosing Email closes both menus. Export is disabled and opens nothing. */
export const Submenu: StoryFn<typeof meta> = () => (
  <MenuRoot data-testid='menu' positioning={positioning}>
    <MenuTrigger>
      Team
      <ChevronDown />
    </MenuTrigger>
    <Portal>
      <MenuPositioner>
        <MenuContent>
          <MenuItem value='members'>Members</MenuItem>
          <MenuRoot positioning={subPositioning}>
            <MenuTriggerItem>
              Invite users
              <ChevronRight />
            </MenuTriggerItem>
            <Portal>
              <MenuPositioner>
                <MenuContent>
                  <MenuItem value='email'>Email</MenuItem>
                  <MenuItem value='message'>Message</MenuItem>
                </MenuContent>
              </MenuPositioner>
            </Portal>
          </MenuRoot>
          <MenuRoot positioning={subPositioning}>
            <MenuTriggerItem disabled>
              Export
              <ChevronRight />
            </MenuTriggerItem>
            <Portal>
              <MenuPositioner>
                <MenuContent>
                  <MenuItem value='csv'>CSV</MenuItem>
                </MenuContent>
              </MenuPositioner>
            </Portal>
          </MenuRoot>
          <MenuItem value='roles'>Roles</MenuItem>
        </MenuContent>
      </MenuPositioner>
    </Portal>
  </MenuRoot>
);

/** Open Text style and click Italic: its check appears and the menu stays open. Strikethrough is disabled. Close and reopen the menu: the checks are kept. */
export const CheckboxItems: StoryFn<typeof meta> = () => (
  <MenuRoot data-testid='menu' positioning={positioning}>
    <MenuTrigger>
      Text style
      <ChevronDown />
    </MenuTrigger>
    <Portal>
      <MenuPositioner>
        <MenuContent>
          <MenuItemGroup>
            <MenuItemGroupLabel>Text style</MenuItemGroupLabel>
            <MenuCheckboxItem value='bold' defaultChecked>
              Bold
              <MenuItemIndicator>
                <Check />
              </MenuItemIndicator>
            </MenuCheckboxItem>
            <MenuCheckboxItem value='italic'>
              Italic
              <MenuItemIndicator>
                <Check />
              </MenuItemIndicator>
            </MenuCheckboxItem>
            <MenuCheckboxItem value='underline' defaultChecked>
              Underline
              <MenuItemIndicator>
                <Check />
              </MenuItemIndicator>
            </MenuCheckboxItem>
            <MenuCheckboxItem value='strikethrough' disabled>
              Strikethrough
              <MenuItemIndicator>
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
    <>
      <MenuRoot data-testid='menu' positioning={positioning}>
        <MenuTrigger>
          View mode
          <ChevronDown />
        </MenuTrigger>
        <Portal>
          <MenuPositioner>
            <MenuContent>
              <MenuRadioItemGroup value={view} onValueChange={handleViewChange}>
                <MenuItemGroupLabel>View mode</MenuItemGroupLabel>
                <MenuRadioItem value='list'>
                  List
                  <MenuItemIndicator>
                    <Check />
                  </MenuItemIndicator>
                </MenuRadioItem>
                <MenuRadioItem value='grid'>
                  Grid
                  <MenuItemIndicator>
                    <Check />
                  </MenuItemIndicator>
                </MenuRadioItem>
                <MenuRadioItem value='compact' disabled>
                  Compact
                  <MenuItemIndicator>
                    <Check />
                  </MenuItemIndicator>
                </MenuRadioItem>
              </MenuRadioItemGroup>
            </MenuContent>
          </MenuPositioner>
        </Portal>
      </MenuRoot>
      <output data-testid='menu-view'>View: {view}</output>
    </>
  );
};

/** Right-click the area, or press and hold it on a touch screen: the menu opens with its corner at the pointer. Or focus the area with Tab and press Shift+F10: it opens under the area with Copy highlighted. */
export const Context: StoryFn<typeof meta> = () => (
  <MenuRoot data-testid='context-menu' positioning={positioning}>
    <MenuContextTrigger tabIndex={0} aria-label='Canvas'>
      Right click here
    </MenuContextTrigger>
    <Portal>
      <MenuPositioner>
        <MenuContent>
          <MenuItem value='copy'>Copy</MenuItem>
          <MenuItem value='paste'>Paste</MenuItem>
        </MenuContent>
      </MenuPositioner>
    </Portal>
  </MenuRoot>
);

const ROWS = ['api-gateway', 'billing', 'search'];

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
    <>
      <MenuRoot
        data-testid='row-menu'
        positioning={positioning}
        onPayloadChange={handlePayloadChange}
        onAction={handleAction}
      >
        <div>
          {ROWS.map(name => (
            <div key={name}>
              {name}
              <MenuTrigger value={name} payload={name} aria-label={`${name} actions`}>
                <Ellipsis />
              </MenuTrigger>
            </div>
          ))}
        </div>
        <Portal>
          <MenuPositioner>
            <MenuContent>
              <MenuItemGroup>
                <MenuItemGroupLabel>{String(row ?? '')}</MenuItemGroupLabel>
                <MenuItem value='archive'>Archive</MenuItem>
                <MenuItem value='rename'>Rename</MenuItem>
              </MenuItemGroup>
            </MenuContent>
          </MenuPositioner>
        </Portal>
      </MenuRoot>
      <output data-testid='row-menu-last'>Last action: {done}</output>
    </>
  );
};

/** `closeOnSelect={false}`: open Zoom and press Zoom in a few times: the menu stays open and the level grows. Reset has its own `closeOnSelect`, so it closes the menu. */
export const KeepOpen: StoryFn<typeof meta> = () => {
  const [zoom, setZoom] = useState(100);

  const handleSelect = (value: string) =>
    setZoom(current => (value === 'in' ? current + 10 : value === 'out' ? current - 10 : 100));

  return (
    <>
      <MenuRoot
        data-testid='zoom-menu'
        positioning={positioning}
        closeOnSelect={false}
        onSelect={handleSelect}
      >
        <MenuTrigger>
          Zoom
          <ChevronDown />
        </MenuTrigger>
        <Portal>
          <MenuPositioner>
            <MenuContent>
              <MenuItem value='in'>Zoom in</MenuItem>
              <MenuItem value='out'>Zoom out</MenuItem>
              <MenuSeparator />
              <MenuItem value='reset' closeOnSelect>
                Reset
              </MenuItem>
            </MenuContent>
          </MenuPositioner>
        </Portal>
      </MenuRoot>
      <output data-testid='zoom-level'>Zoom: {zoom}%</output>
    </>
  );
};

/** `modal` and `tab='trap'`: open Share. The page behind is inert and its scroll locked, and Tab stays in the menu. Escape or a press outside closes it, and the press reaches nothing. */
export const Modal: StoryFn<typeof meta> = () => (
  <MenuRoot data-testid='share-menu' positioning={positioning} modal tab='trap'>
    <MenuTrigger>
      Share
      <ChevronDown />
    </MenuTrigger>
    <Portal>
      <MenuPositioner>
        <MenuContent>
          <MenuItem value='link'>Copy link</MenuItem>
          <MenuItem value='email'>Email</MenuItem>
        </MenuContent>
      </MenuPositioner>
    </Portal>
  </MenuRoot>
);

/** The open state is the story's: the line reads it, with why it last changed. Open Actions with a click, then close it with Escape or a press outside: each reason shows. */
export const Controlled: StoryFn<typeof meta> = () => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('none');

  const handleOpenChange = (next: boolean, details: { reason: string }) => {
    setOpen(next);
    setReason(details.reason);
  };

  return (
    <>
      <MenuRoot
        data-testid='menu'
        positioning={positioning}
        open={open}
        onOpenChange={handleOpenChange}
      >
        <MenuTrigger>
          Actions
          <ChevronDown />
        </MenuTrigger>
        <Portal>
          <MenuPositioner>
            <MenuContent>
              <MenuItem value='duplicate'>Duplicate</MenuItem>
              <MenuItem value='delete'>Delete</MenuItem>
            </MenuContent>
          </MenuPositioner>
        </Portal>
      </MenuRoot>
      <output data-testid='menu-open'>
        Open: {open ? 'yes' : 'no'} ({reason})
      </output>
    </>
  );
};
