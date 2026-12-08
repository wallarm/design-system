// The lab SearchModal. DS has no SearchModal unit or e2e tests, so every row of the recon parity
// checklist (searchmodal.md §6) is a test here, plus the SM-B fixes, the types, the exports, the
// patterns and the look.
import { type MouseEvent, type ReactElement, type ReactNode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { setAnnouncer } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';
import { Button } from '../../components/Button';
import * as DsIndex from '../../components/SearchModal';
import * as DsStories from '../../components/SearchModal/SearchModal.stories';
import type { SearchModalInputProps as DsInputProps } from '../../components/SearchModal/SearchModalInput';
import { Drawer, DrawerContent } from '../Drawer';
import { lookParity } from '../testing/lookParity';
import type { Equals } from '../testing/typeEquals';
import type {
  SearchModalBodyProps,
  SearchModalContentProps,
  SearchModalEmptyProps,
  SearchModalFooterProps,
  SearchModalGroupLabelProps,
  SearchModalGroupProps,
  SearchModalInputProps,
  SearchModalItemProps,
  SearchModalItemSelectDetails,
  SearchModalOpenChangeDetails,
  SearchModalOpenChangeReason,
  SearchModalProps,
  SearchModalQueryChangeDetails,
  SearchModalQueryChangeReason,
  SearchModalTriggerProps,
} from './index';
import * as LabIndex from './index';
import {
  SearchModal,
  SearchModalBody,
  SearchModalContent,
  SearchModalEmpty,
  SearchModalFooter,
  SearchModalGroup,
  SearchModalGroupLabel,
  SearchModalInput,
  SearchModalItem,
  SearchModalTrigger,
} from './index';
import * as LabStories from './SearchModal.stories';

const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const flush = async () => {
  await frame();
  await frame();
  await act(() => new Promise(resolve => setTimeout(resolve, 0)));
};

function mouse(type: string, target: Element) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, composed: true, pointerType: 'mouse', button: 0 }),
  );
}
async function press(target: Element) {
  act(() => {
    mouse('pointerdown', target);
    mouse('pointerup', target);
    fireEvent.click(target);
  });
  await flush();
}
async function key(
  init: KeyboardEventInit,
  target: Element = document.activeElement ?? document.body,
) {
  act(() => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }),
    );
  });
  await flush();
}
const hotkey = (init: KeyboardEventInit = {}, target?: Element) =>
  key({ key: 'k', ctrlKey: true, ...init }, target);

const byId = (id: string) => screen.queryByTestId(id);
const input = () => screen.getByRole('combobox') as HTMLInputElement;
const rows = () => screen.queryAllByRole('option');
const highlighted = () =>
  rows().flatMap((row, index) => (row.hasAttribute('data-highlighted') ? [index] : []));

let scrolled: Element[] = [];
beforeEach(() => {
  scrolled = [];
  Element.prototype.scrollIntoView = function (this: Element) {
    scrolled.push(this);
  };
});
afterEach(() => {
  cleanup();
  delete (Element.prototype as Partial<Element>).scrollIntoView;
  expect(document.querySelectorAll('[inert]')).toHaveLength(0);
  window.location.hash = '';
});

type Row = { label: string; disabled?: boolean; href?: string };
const ROWS: Row[] = [{ label: 'Scanner' }, { label: 'API Security' }, { label: 'Cloud WAF' }];

interface FixtureProps extends Partial<SearchModalProps> {
  rows?: Row[];
  trigger?: boolean;
  closeOnSelect?: boolean;
  onItemClick?: (event: MouseEvent) => void;
  onSelect?: (details: SearchModalItemSelectDetails) => void;
  inputProps?: SearchModalInputProps;
  contentProps?: Partial<SearchModalContentProps>;
  extra?: ReactNode;
}

function Fixture({
  rows: list = ROWS,
  trigger = true,
  closeOnSelect,
  onItemClick,
  onSelect,
  inputProps,
  contentProps,
  extra,
  children,
  ...props
}: FixtureProps) {
  return (
    <SearchModal data-testid='search' {...props}>
      {trigger ? <SearchModalTrigger>Search</SearchModalTrigger> : null}
      <SearchModalContent {...contentProps}>
        <SearchModalInput placeholder='Search…' {...inputProps} />
        <SearchModalBody>
          <SearchModalGroup>
            <SearchModalGroupLabel>Jump to</SearchModalGroupLabel>
            {list.map(row =>
              row.href ? (
                <SearchModalItem
                  key={row.label}
                  asChild
                  disabled={row.disabled}
                  closeOnSelect={closeOnSelect}
                  onSelect={onSelect}
                >
                  <a href={row.href} onClick={onItemClick}>
                    {row.label}
                  </a>
                </SearchModalItem>
              ) : (
                <SearchModalItem
                  key={row.label}
                  disabled={row.disabled}
                  closeOnSelect={closeOnSelect}
                  onClick={onItemClick}
                  onSelect={onSelect}
                >
                  {row.label}
                </SearchModalItem>
              ),
            )}
            {list.length ? null : <SearchModalEmpty>No results</SearchModalEmpty>}
          </SearchModalGroup>
          {extra}
        </SearchModalBody>
        <SearchModalFooter />
      </SearchModalContent>
      {children}
    </SearchModal>
  );
}

async function mount(element: ReactElement) {
  const view = render(element);
  await flush();
  return view;
}
async function openByKeyboard(props: FixtureProps = {}) {
  const view = await mount(<Fixture {...props} />);
  act(() => byId('search--trigger')?.focus());
  await key({ key: 'Enter' }, byId('search--trigger') as Element);
  // A native button clicks on Enter; jsdom doesn't, so the press comes as the click.
  fireEvent.click(byId('search--trigger') as Element);
  await flush();
  return view;
}

describe('Open paths', () => {
  it('opens on a trigger click with trigger-press', async () => {
    const onOpenChange = rs.fn();
    await mount(<Fixture onOpenChange={onOpenChange} />);
    await press(byId('search--trigger') as Element);
    expect(byId('search--content')).not.toBeNull();
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
  });

  it('opens on trigger Enter and Space (a native button)', async () => {
    await mount(<Fixture />);
    const trigger = byId('search--trigger') as HTMLButtonElement;
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger.type).toBe('button');
    act(() => trigger.focus());
    await userEvent.keyboard('{Enter}');
    await flush();
    expect(byId('search--content')).not.toBeNull();
    await key({ key: 'Escape' });
    await flush();
    expect(byId('search--content')).toBeNull();
    act(() => trigger.focus());
    await userEvent.keyboard(' ');
    await flush();
    expect(byId('search--content')).not.toBeNull();
  });

  it('Ctrl+K and Meta+K toggle, also from the input, with shortcut (uncontrolled, SM-B6)', async () => {
    const onOpenChange = rs.fn();
    await mount(<Fixture onOpenChange={onOpenChange} />);
    await hotkey();
    expect(byId('search--content')).not.toBeNull();
    expect(document.activeElement).toBe(input());
    await hotkey({ ctrlKey: false, metaKey: true }, input());
    expect(byId('search--content')).toBeNull();
    expect(onOpenChange.mock.calls.map(([open, d]) => [open, d.reason])).toEqual([
      [true, 'shortcut'],
      [false, 'shortcut'],
    ]);
  });

  it('opens on the physical K on another layout and with Caps Lock (SM-B5)', async () => {
    await mount(<Fixture />);
    await hotkey({ key: 'л', code: 'KeyK' });
    expect(byId('search--content')).not.toBeNull();
    await hotkey({ key: 'K', code: 'KeyK' });
    expect(byId('search--content')).toBeNull();
  });

  it('does not open on K alone or another letter', async () => {
    await mount(<Fixture />);
    await key({ key: 'k' });
    await hotkey({ key: 'j', code: 'KeyJ' });
    expect(byId('search--content')).toBeNull();
  });

  it('an auto-repeat keydown toggles nothing (SM-B10)', async () => {
    await mount(<Fixture />);
    await hotkey({ repeat: true });
    expect(byId('search--content')).toBeNull();
  });

  it('a Ctrl+K another listener already prevented does not toggle (SM-B14)', async () => {
    await mount(<Fixture />);
    const editor = document.createElement('div');
    document.body.append(editor);
    editor.addEventListener('keydown', event => event.preventDefault());
    await hotkey({}, editor);
    expect(byId('search--content')).toBeNull();
    await hotkey({ isComposing: true });
    expect(byId('search--content')).toBeNull();
    editor.remove();
  });

  it('a controlled SearchModal toggles through onOpenChange only', async () => {
    const onOpenChange = rs.fn();
    await mount(<Fixture open={false} onOpenChange={onOpenChange} />);
    await hotkey();
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'shortcut' }),
    );
    expect(byId('search--content')).toBeNull();
    cleanup();
    onOpenChange.mockClear();
    await mount(<Fixture open onOpenChange={onOpenChange} />);
    await hotkey();
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'shortcut' }),
    );
    expect(byId('search--content')).not.toBeNull();
  });
});

describe('Focus', () => {
  it('focuses the input after open; Tab and Shift+Tab stay on it (S2)', async () => {
    await openByKeyboard();
    expect(document.activeElement).toBe(input());
    for (const row of rows()) expect(row.tabIndex).toBe(-1);
    await userEvent.tab();
    expect(document.activeElement).toBe(input());
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(input());
  });

  it('returns focus to the trigger on Escape, an outside press and an item select', async () => {
    await openByKeyboard();
    await key({ key: 'Escape' });
    expect(document.activeElement).toBe(byId('search--trigger'));

    await press(byId('search--trigger') as Element);
    await press(document.querySelector('[data-slot=dialog-backdrop]') as Element);
    expect(byId('search--content')).toBeNull();
    expect(document.activeElement).toBe(byId('search--trigger'));

    await press(byId('search--trigger') as Element);
    await press(rows()[1] as Element);
    expect(byId('search--content')).toBeNull();
    expect(document.activeElement).toBe(byId('search--trigger'));
  });

  it('returns focus to the opener button with no trigger', async () => {
    function Controlled() {
      const [open, setOpen] = useState(false);
      const handleOpen = () => setOpen(true);
      return (
        <>
          <Button data-testid='opener' onClick={handleOpen}>
            Open
          </Button>
          <Fixture trigger={false} open={open} onOpenChange={setOpen} />
        </>
      );
    }
    await mount(<Controlled />);
    const opener = byId('opener') as HTMLElement;
    act(() => opener.focus());
    fireEvent.click(opener);
    await flush();
    expect(document.activeElement).toBe(input());
    await key({ key: 'Escape' });
    expect(byId('search--content')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

describe('Keys', () => {
  it('highlights row 0 after a keyboard open (SM-B1), named by aria-activedescendant', async () => {
    await openByKeyboard();
    expect(highlighted()).toEqual([0]);
    expect(input().getAttribute('aria-activedescendant')).toBe(rows()[0]?.id);
    expect(rows()[0]?.getAttribute('aria-selected')).toBe('true');
  });

  it('ArrowDown and ArrowUp move and wrap; disabled rows are skipped', async () => {
    await openByKeyboard({
      rows: [{ label: 'A' }, { label: 'B', disabled: true }, { label: 'C' }],
    });
    await key({ key: 'ArrowDown' });
    expect(highlighted()).toEqual([2]);
    await key({ key: 'ArrowDown' });
    expect(highlighted()).toEqual([0]);
    await key({ key: 'ArrowUp' });
    expect(highlighted()).toEqual([2]);
    expect(scrolled.at(-1)).toBe(rows()[2]);
  });

  it('Enter runs the highlighted link: onClick once, the hash, onSelect, the close', async () => {
    const onItemClick = rs.fn();
    const onSelect = rs.fn();
    const rowsWithLinks = ROWS.map(row => ({ ...row, href: `#${row.label.replace(' ', '-')}` }));
    await openByKeyboard({ rows: rowsWithLinks, onItemClick, onSelect });
    await key({ key: 'ArrowDown' });
    await key({ key: 'Enter' });
    expect(onItemClick).toHaveBeenCalledTimes(1);
    expect(window.location.hash).toBe('#API-Security');
    expect(onSelect).toHaveBeenCalledWith({ event: expect.any(Event) });
    expect(byId('search--content')).toBeNull();
  });

  it('Enter during IME composition does nothing (SM-B11)', async () => {
    const onSelect = rs.fn();
    await openByKeyboard({ onSelect });
    await key({ key: 'Enter', isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();
    expect(byId('search--content')).not.toBeNull();
  });

  it('typing re-highlights row 0', async () => {
    await openByKeyboard();
    await key({ key: 'ArrowDown' });
    expect(highlighted()).toEqual([1]);
    await userEvent.type(input(), 'a');
    await flush();
    expect(highlighted()).toEqual([0]);
  });

  it('typing says no result count (DS parity: the twin opts out of UI SDK announcements)', async () => {
    const announced = rs.fn();
    setAnnouncer(announced);
    try {
      await openByKeyboard();
      await userEvent.type(input(), 'a');
      await act(() => new Promise(resolve => setTimeout(resolve, 700)));
      expect(announced).not.toHaveBeenCalled();
    } finally {
      setAnnouncer(undefined);
    }
  });

  it('Home and End stay with the caret', async () => {
    await openByKeyboard();
    await key({ key: 'ArrowDown' });
    await key({ key: 'End' });
    await key({ key: 'Home' });
    expect(highlighted()).toEqual([1]);
  });

  it('Escape with a query closes and leaves the query alone (no onQueryChange)', async () => {
    const onQueryChange = rs.fn();
    await openByKeyboard({ onQueryChange });
    await userEvent.type(input(), 'sca');
    onQueryChange.mockClear();
    await key({ key: 'Escape' });
    expect(byId('search--content')).toBeNull();
    expect(onQueryChange).not.toHaveBeenCalled();
  });
});

describe('Pointer', () => {
  it('pointermove highlights; a mount under a resting cursor does not (SM-B2), no scroll (SM-B13)', async () => {
    await openByKeyboard();
    const [, second, third] = rows() as HTMLElement[];
    fireEvent.pointerEnter(third as HTMLElement);
    fireEvent.mouseEnter(third as HTMLElement);
    await flush();
    expect(highlighted()).toEqual([0]);
    scrolled = [];
    fireEvent.pointerMove(second as HTMLElement);
    await flush();
    expect(highlighted()).toEqual([1]);
    expect(scrolled).toEqual([]);
  });

  it('a click runs onClick, then onSelect, then closes with item-press', async () => {
    const calls: string[] = [];
    const onOpenChange = rs.fn((open: boolean) => calls.push(`open:${open}`));
    await mount(
      <Fixture
        defaultOpen
        onOpenChange={onOpenChange}
        onItemClick={() => calls.push('click')}
        onSelect={() => calls.push('select')}
      />,
    );
    await press(rows()[2] as Element);
    expect(calls).toEqual(['click', 'select', 'open:false']);
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('closeOnSelect=false stays open with focus in the input', async () => {
    const onSelect = rs.fn();
    await openByKeyboard({ closeOnSelect: false, onSelect });
    await press(rows()[1] as Element);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(byId('search--content')).not.toBeNull();
    expect(document.activeElement).toBe(input());
  });

  it('an asChild link that prevents its own click still selects and closes (DS Radix Slot parity)', async () => {
    const calls: string[] = [];
    const onOpenChange = rs.fn((open: boolean) => calls.push(`open:${open}`));
    await mount(
      <Fixture
        defaultOpen
        rows={[{ label: 'Spa', href: '#spa' }]}
        onOpenChange={onOpenChange}
        onItemClick={event => {
          event.preventDefault();
          calls.push('click');
        }}
        onSelect={() => calls.push('select')}
      />,
    );
    await press(rows()[0] as Element);
    expect(calls).toEqual(['click', 'select', 'open:false']);
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(window.location.hash).toBe('');
  });

  it('Enter on a highlighted asChild link that prevents its own click still selects', async () => {
    const onSelect = rs.fn();
    const onItemClick = rs.fn((event: MouseEvent) => event.preventDefault());
    await mount(
      <Fixture
        defaultOpen
        rows={[{ label: 'Spa', href: '#spa' }]}
        onItemClick={onItemClick}
        onSelect={onSelect}
      />,
    );
    await key({ key: 'ArrowDown' });
    await key({ key: 'Enter' });
    expect(onItemClick).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(byId('search--content')).toBeNull();
  });

  it('a disabled asChild link does not navigate and runs nothing (SM-B8)', async () => {
    const onItemClick = rs.fn();
    const onSelect = rs.fn();
    await mount(
      <Fixture
        defaultOpen
        rows={[{ label: 'Off', href: '#off', disabled: true }]}
        onItemClick={onItemClick}
        onSelect={onSelect}
      />,
    );
    const link = rows()[0] as HTMLElement;
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(fireEvent.click(link)).toBe(false);
    expect(onSelect).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('');
    expect(byId('search--content')).not.toBeNull();
  });
});

describe('Query', () => {
  it('Clear empties the query with clear-press and refocuses the input', async () => {
    const onQueryChange = rs.fn();
    await openByKeyboard({ onQueryChange });
    await userEvent.type(input(), 'ab');
    const clear = screen.getByRole('button', { name: 'Clear search' });
    expect(clear.tabIndex).toBe(-1);
    act(() => clear.focus());
    fireEvent.click(clear);
    await flush();
    expect(input().value).toBe('');
    expect(document.activeElement).toBe(input());
    expect(onQueryChange).toHaveBeenLastCalledWith(
      '',
      expect.objectContaining({ reason: 'clear-press' }),
    );
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
  });

  it('the ESC button closes with close-press', async () => {
    const onOpenChange = rs.fn();
    await openByKeyboard({ onOpenChange });
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close.tabIndex).toBe(-1);
    await press(close);
    expect(byId('search--content')).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: 'close-press' }),
    );
  });

  it('reopening shows an empty query, through onQueryChange (SM-B4)', async () => {
    const onQueryChange = rs.fn();
    await openByKeyboard({ onQueryChange });
    await userEvent.type(input(), 'sca');
    await key({ key: 'Escape' });
    onQueryChange.mockClear();
    await press(byId('search--trigger') as Element);
    expect(input().value).toBe('');
    expect(onQueryChange).toHaveBeenCalledWith(
      '',
      expect.objectContaining({ reason: 'imperative' }),
    );
  });

  it('reopening resets to defaultQuery when uncontrolled', async () => {
    await openByKeyboard({ defaultQuery: 'api' });
    expect(input().value).toBe('api');
    await userEvent.type(input(), 'x');
    await key({ key: 'Escape' });
    await press(byId('search--trigger') as Element);
    expect(input().value).toBe('api');
  });

  it("a controlled non-empty query gets onQueryChange('', imperative) on open", async () => {
    const onQueryChange = rs.fn();
    function Controlled() {
      const [query, setQuery] = useState('sca');
      const handleQuery = (next: string, details: SearchModalQueryChangeDetails) => {
        onQueryChange(next, details);
        setQuery(next);
      };
      return <Fixture query={query} onQueryChange={handleQuery} />;
    }
    await mount(<Controlled />);
    expect(onQueryChange).not.toHaveBeenCalled();
    await press(byId('search--trigger') as Element);
    expect(onQueryChange).toHaveBeenCalledWith(
      '',
      expect.objectContaining({ reason: 'imperative' }),
    );
    expect(input().value).toBe('');
  });
});

describe('details.cancel() keeps the value, uncontrolled (Review Focus 4)', () => {
  it('on escape', async () => {
    const onOpenChange = rs.fn((_open: boolean, details: SearchModalOpenChangeDetails) => {
      if (details.reason === 'escape-key') details.cancel();
    });
    await mount(<Fixture defaultOpen onOpenChange={onOpenChange} />);
    await key({ key: 'Escape' }, input());
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
    expect(byId('search--content')).not.toBeNull();
  });

  it('on input-change', async () => {
    const onQueryChange = rs.fn((_query: string, details: SearchModalQueryChangeDetails) => {
      details.cancel();
    });
    await mount(<Fixture defaultOpen onQueryChange={onQueryChange} />);
    await userEvent.type(input(), 'a');
    expect(onQueryChange).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({ reason: 'input-change' }),
    );
    expect(input().value).toBe('');
  });
});

describe('Nesting in a lab Drawer', () => {
  function InDrawer({ onOpenChange }: { onOpenChange: SearchModalProps['onOpenChange'] }) {
    const [drawer, setDrawer] = useState(true);
    const handleClose = () => setDrawer(false);
    return (
      <>
        <Drawer open={drawer}>
          <DrawerContent>
            <Fixture defaultOpen onOpenChange={onOpenChange} />
          </DrawerContent>
        </Drawer>
        <button type='button' data-testid='close-drawer' onClick={handleClose}>
          close
        </button>
      </>
    );
  }

  it('the positioner z follows --layer-index (SM-B12); the Drawer closing closes it (parent-close)', async () => {
    const onOpenChange = rs.fn();
    await mount(<InDrawer onOpenChange={onOpenChange} />);
    const positioner = byId('search--content')?.parentElement as HTMLElement;
    expect(positioner.getAttribute('data-slot')).toBe('dialog-positioner');
    expect(positioner.style.getPropertyValue('--layer-index')).toBe('1');
    expect(positioner.className).toContain(
      'z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio))+1)]',
    );
    act(() => (byId('close-drawer') as HTMLElement).click());
    await flush();
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
    expect(byId('search--content')).toBeNull();
  });
});

describe('SearchModalInput pass-through', () => {
  it('ref, className, data-testid, analytics and onChange land on the <input>', async () => {
    const ref = { current: null as HTMLInputElement | null };
    const onChange = rs.fn();
    await mount(
      <Fixture
        defaultOpen
        inputProps={{
          ref,
          className: 'own',
          'data-testid': 'field',
          onChange,
          ...{ 'data-analytics-id': 'search-field' },
        }}
      />,
    );
    const field = byId('field') as HTMLInputElement;
    expect(field.tagName).toBe('INPUT');
    expect(ref.current).toBe(field);
    expect(field.classList.contains('own')).toBe(true);
    expect(field.getAttribute('data-analytics-id')).toBe('search-field');
    expect(field.getAttribute('autocomplete')).toBe('off');
    expect(byId('search--input')?.tagName).toBe('DIV');
    expect(byId('search--input')?.getAttribute('data-slot')).toBe('search-modal-input');
    await userEvent.type(field, 'w');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(field.value).toBe('w');
  });

  it('shows the Loader with loading', async () => {
    await mount(<Fixture defaultOpen inputProps={{ loading: true }} />);
    expect(byId('search--input')?.querySelector('[data-role=spinner]')).not.toBeNull();
  });
});

describe('Test ids, slots and analytics', () => {
  it('cascades the DS test ids onto the DS elements', async () => {
    await mount(<Fixture defaultOpen rows={[]} />);
    expect(byId('search')?.getAttribute('data-slot')).toBe('search-modal');
    expect(byId('search')?.className).toBe('contents');
    const slots: Record<string, string> = {
      trigger: 'search-modal-trigger',
      content: 'search-modal-content',
      input: 'search-modal-input',
      body: 'search-modal-body',
      group: 'search-modal-group',
      'group-label': 'search-modal-group-label',
      empty: 'search-modal-empty',
      footer: 'search-modal-footer',
    };
    for (const [slot, dataSlot] of Object.entries(slots))
      expect(byId(`search--${slot}`)?.getAttribute('data-slot')).toBe(dataSlot);
    cleanup();
    await mount(<Fixture defaultOpen />);
    expect(rows().map(row => row.getAttribute('data-testid'))).toEqual(
      ROWS.map(() => 'search--item'),
    );
    expect(rows()[0]?.getAttribute('data-slot')).toBe('search-modal-item');
  });

  it('analytics attributes land on the trigger, input, item and content', async () => {
    const a = (id: string) => ({ 'data-analytics-id': id });
    render(
      <SearchModal defaultOpen>
        <SearchModalTrigger {...a('t')}>Search</SearchModalTrigger>
        <SearchModalContent {...a('c')}>
          <SearchModalInput {...a('i')} />
          <SearchModalBody>
            <SearchModalItem {...a('r')}>Row</SearchModalItem>
          </SearchModalBody>
        </SearchModalContent>
      </SearchModal>,
    );
    await flush();
    expect(screen.getByText('Search').getAttribute('data-analytics-id')).toBe('t');
    expect(screen.getByRole('dialog').getAttribute('data-analytics-id')).toBe('c');
    expect(input().getAttribute('data-analytics-id')).toBe('i');
    expect(rows()[0]?.getAttribute('data-analytics-id')).toBe('r');
  });

  it('names the dialog "Search" by default; the author wins (SM-B7)', async () => {
    await mount(<Fixture defaultOpen />);
    expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('Search');
    cleanup();
    await mount(<Fixture defaultOpen contentProps={{ 'aria-label': 'Find' }} />);
    expect(screen.getByRole('dialog').getAttribute('aria-label')).toBe('Find');
  });

  it('groups are labelled by their label; the listbox by the input', async () => {
    await mount(<Fixture defaultOpen />);
    expect(byId('search--group')?.getAttribute('aria-labelledby')).toBe(
      byId('search--group-label')?.id,
    );
    expect(screen.getByRole('listbox').getAttribute('aria-labelledby')).toBe(input().id);
  });
});

describe('Pattern', () => {
  it("checkPattern(content, 'dialog') gives 0 problems", async () => {
    const { container } = render(
      <div>
        <button type='button'>before</button>
        <Fixture />
        <button type='button'>after</button>
      </div>,
    );
    await flush();
    act(() => byId('search--trigger')?.focus());
    await userEvent.keyboard('{Enter}');
    await flush();
    await checkPattern(container.firstElementChild as Element, 'dialog', { act });
    await key({ key: 'Escape' });
  });

  // The list is always open, so the checker's Escape steps (the popup closes, focus stays on the
  // field) don't apply: Escape closes the whole dialog and focus goes back to the trigger, pinned
  // in Focus and Keys above. The fixture names the field: a placeholder is its only name in DS
  // (browsers use it; the checker doesn't).
  it("checkPattern(input, 'combobox') gives 0 problems", async () => {
    await mount(<Fixture defaultOpen inputProps={{ 'aria-label': 'Search' }} />);
    await checkPattern(input(), 'combobox', {
      act,
      exempt: ['Escape should close its popup', 'focus stays here when Escape closes the popup'],
    });
  });
});

// One fixture per DS story, written once over the lab or the DS parts (the same names).
type Kit = typeof LabIndex;
const LAB = LabIndex;
const DS = DsIndex as unknown as Kit;
const group = (K: Kit, label: string, items: ReactNode) => (
  <K.SearchModalGroup>
    <K.SearchModalGroupLabel>{label}</K.SearchModalGroupLabel>
    {items}
  </K.SearchModalGroup>
);
const shell = (K: Kit, body: ReactNode) => (
  <K.SearchModal data-testid='search'>
    <K.SearchModalTrigger>Search</K.SearchModalTrigger>
    <K.SearchModalContent>
      <K.SearchModalInput placeholder='Search…' />
      <K.SearchModalBody>{body}</K.SearchModalBody>
      <K.SearchModalFooter />
    </K.SearchModalContent>
  </K.SearchModal>
);
const fixtures: Record<string, (K: Kit) => ReactElement> = {
  Basic: K =>
    shell(
      K,
      <>
        {group(
          K,
          'Quick actions',
          ['Ask Wally', 'Switch tenant'].map(l => (
            <K.SearchModalItem key={l}>{l}</K.SearchModalItem>
          )),
        )}
        {group(
          K,
          'Jump to',
          ['Scanner', 'API Security'].map(l => <K.SearchModalItem key={l}>{l}</K.SearchModalItem>),
        )}
      </>,
    ),
  Scrollable: K =>
    shell(
      K,
      group(
        K,
        'All features',
        Array.from({ length: 30 }, (_, i) => `Feature ${i + 1}`).map(l => (
          <K.SearchModalItem key={l}>{l}</K.SearchModalItem>
        )),
      ),
    ),
  DisabledItems: K =>
    shell(
      K,
      group(
        K,
        'Quick actions',
        <>
          <K.SearchModalItem>Ask Wally</K.SearchModalItem>
          <K.SearchModalItem disabled>Switch tenant</K.SearchModalItem>
          <K.SearchModalItem>Create…</K.SearchModalItem>
        </>,
      ),
    ),
  EmptyRecents: K =>
    shell(
      K,
      <>
        {group(
          K,
          'Quick actions',
          ['Ask Wally', 'Switch tenant', 'Create…'].map(l => (
            <K.SearchModalItem key={l}>{l}</K.SearchModalItem>
          )),
        )}
        {group(K, 'Recent', <K.SearchModalEmpty>Nothing recent yet</K.SearchModalEmpty>)}
      </>,
    ),
};

// Open, then ArrowDown: both show row 1 (DS shows none before the first move, SM-B1).
const openAndMove = async () => {
  await userEvent.click(screen.getByTestId('search--trigger'));
  await flush();
  await userEvent.keyboard('{ArrowDown}');
  await flush();
};

const PARITY = {
  prepare: openAndMove,
  // The new field slot (DS's <input> has none); the positioner's layer-aware z (SM-B12).
  ignoreSlots: ['search-modal-input-field', 'dialog-positioner'],
  // Lab-only state on the row no DS style reads: the kernel highlight and disabled flags.
  ignoreAttrs: { 'search-modal-item': ['data-highlighted', 'aria-disabled', 'data-disabled'] },
};

describe('Look parity with components/SearchModal', () => {
  for (const [name, fixture] of Object.entries(fixtures)) {
    it(`${name}, open, row 1 highlighted`, async () => {
      expect(await lookParity(fixture(LAB), fixture(DS), PARITY)).toBe('');
    });
  }
});

describe('Public API', () => {
  it('has a lab story for every DS story, plus InDrawer', () => {
    expect(Object.keys(LabStories).sort()).toEqual(
      [...Object.keys(DsStories).filter(name => name !== 'default'), 'InDrawer', 'default'].sort(),
    );
  });

  it('exports these values (no context hook, S1)', () => {
    expect(Object.keys(LabIndex).sort()).toEqual([
      'SearchModal',
      'SearchModalBody',
      'SearchModalContent',
      'SearchModalEmpty',
      'SearchModalFooter',
      'SearchModalGroup',
      'SearchModalGroupLabel',
      'SearchModalInput',
      'SearchModalItem',
      'SearchModalTrigger',
    ]);
    expect('useSearchModalContext' in LabIndex).toBe(false);
    expect('useSearchModalContext' in DsIndex).toBe(true);
  });

  it('pins the props (spec §3.2) and the DS ones kept', () => {
    type DsRoot = DsIndex.SearchModalProps;
    type DsItem = DsIndex.SearchModalItemProps;
    type KeptInput = Exclude<keyof DsInputProps, 'onChange'>;
    type Pins = [
      Equals<
        keyof SearchModalProps,
        | 'children'
        | 'open'
        | 'defaultOpen'
        | 'onOpenChange'
        | 'query'
        | 'defaultQuery'
        | 'onQueryChange'
        | 'autoHighlight'
        | 'data-testid'
      >,
      Equals<
        Pick<SearchModalProps, 'children' | 'open' | 'data-testid'>,
        Pick<DsRoot, 'children' | 'open' | 'data-testid'>
      >,
      Equals<
        Parameters<NonNullable<SearchModalProps['onOpenChange']>>,
        [boolean, SearchModalOpenChangeDetails]
      >,
      Equals<
        SearchModalOpenChangeReason,
        | 'trigger-press'
        | 'shortcut'
        | 'escape-key'
        | 'outside-press'
        | 'close-press'
        | 'item-press'
        | 'parent-close'
      >,
      Equals<SearchModalOpenChangeDetails['reason'], SearchModalOpenChangeReason>,
      Equals<
        Parameters<NonNullable<SearchModalProps['onQueryChange']>>,
        [string, SearchModalQueryChangeDetails]
      >,
      Equals<SearchModalQueryChangeReason, 'input-change' | 'clear-press' | 'imperative'>,
      Equals<SearchModalQueryChangeDetails['reason'], SearchModalQueryChangeReason>,
      Equals<SearchModalProps['autoHighlight'], boolean | undefined>,
      Equals<
        Parameters<NonNullable<SearchModalItemProps['onSelect']>>,
        [SearchModalItemSelectDetails]
      >,
      Equals<SearchModalItemSelectDetails, { event: Event }>,
      Equals<SearchModalItemProps['value'], string | undefined>,
      Equals<
        Pick<SearchModalItemProps, 'asChild' | 'disabled' | 'closeOnSelect'>,
        Pick<DsItem, 'asChild' | 'disabled' | 'closeOnSelect'>
      >,
      // The input keeps every DS key; `onChange` is new (DS omitted it), `defaultValue` is gone.
      Equals<Exclude<KeptInput, keyof SearchModalInputProps>, 'defaultValue'>,
      Equals<SearchModalInputProps['loading'], DsInputProps['loading']>,
      Equals<Extract<keyof DsInputProps, 'onChange'>, never>,
      Equals<Extract<keyof SearchModalInputProps, 'onChange'>, 'onChange'>,
      Equals<Extract<keyof SearchModalInputProps, 'value' | 'defaultValue'>, never>,
      Equals<SearchModalTriggerProps['value'], string | undefined>,
      Equals<SearchModalTriggerProps['asChild'], boolean | undefined>,
    ];
    const pins: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
    const parts: [
      SearchModalContentProps,
      SearchModalBodyProps,
      SearchModalGroupProps,
      SearchModalGroupLabelProps,
      SearchModalEmptyProps,
      SearchModalFooterProps,
    ] = [
      { children: null },
      { children: null },
      { children: null },
      { children: null },
      { children: null },
      {},
    ];
    expect(parts).toHaveLength(6);
    // A DS `(open: boolean) => void` and `() => void` onSelect still fit.
    const ds: NonNullable<DsRoot['onOpenChange']> = () => undefined;
    const select: NonNullable<DsItem['onSelect']> = () => undefined;
    const lab: SearchModalProps = { children: null, onOpenChange: ds };
    const item: SearchModalItemProps = { onSelect: select };
    expect([lab, item]).toHaveLength(2);
  });
});
