// Ported from components/DropdownMenu/DropdownMenu.test.tsx: all 14 scenarios, with the lab API
// (`onOpenChange(open, details)`, `onValueChange(value)`). The rest pins the lab API, look parity
// with every components/DropdownMenu story (open), the DS defaults, typing in the search input
// (Review Focus 4) and a lab Tooltip nesting in an item.
import type { ComponentProps, ReactElement, Ref } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import {
  type ChangeDetails,
  type MenuData,
  type PositionOptions,
  topLayer,
} from '@wallarm-org/behaviors';
import { MenuItems } from '@wallarm-org/behaviors/react';
import { checkPattern } from '@wallarm-org/behaviors/testing';
import { Button } from '../../../components/Button';
import * as Ark from '../../../components/DropdownMenu';
import {
  dropdownMenuClassNames,
  dropdownMenuItemVariants,
} from '../../../components/DropdownMenu/classes';
import { Kbd, KbdGroup } from '../../../components/Kbd';
import { CirclePlus, Earth, LayoutTemplate, Plus } from '../../../icons';
import { lookParity } from '../../testing/lookParity';
import { parentLayer } from '../../testing/parentLayer';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import type { Equals } from '../../testing/typeEquals';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';
import { contentClassNames } from './DropdownMenuContent';
import * as Lab from './index';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  type DropdownMenuCheckboxItemCheckedChangeDetails,
  type DropdownMenuCheckboxItemCheckedChangeReason,
  type DropdownMenuCheckboxItemProps,
  DropdownMenuContent,
  type DropdownMenuContentProps,
  DropdownMenuContextTrigger,
  type DropdownMenuContextTriggerProps,
  type DropdownMenuFooterProps,
  DropdownMenuGroup,
  type DropdownMenuGroupProps,
  type DropdownMenuHighlightChangeDetails,
  type DropdownMenuHighlightChangeReason,
  DropdownMenuInput,
  type DropdownMenuInputProps,
  DropdownMenuItem,
  type DropdownMenuItemContentProps,
  type DropdownMenuItemDescriptionProps,
  type DropdownMenuItemIconProps,
  type DropdownMenuItemIndicatorProps,
  type DropdownMenuItemProps,
  type DropdownMenuItemSelectDetails,
  type DropdownMenuItemTextProps,
  DropdownMenuLabel,
  type DropdownMenuOpenChangeDetails,
  type DropdownMenuOpenChangeReason,
  type DropdownMenuProps,
  DropdownMenuRadioGroup,
  type DropdownMenuRadioGroupProps,
  type DropdownMenuRadioGroupValueChangeDetails,
  type DropdownMenuRadioGroupValueChangeReason,
  DropdownMenuRadioItem,
  type DropdownMenuRadioItemProps,
  DropdownMenuSeparator,
  type DropdownMenuShortcutProps,
  DropdownMenuTrigger,
  DropdownMenuTriggerItem,
  type DropdownMenuTriggerItemProps,
  type DropdownMenuTriggerProps,
} from './index';

const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to DropdownMenuTrigger via asChild', async () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button data-testid='trigger' data-analytics-id='OPEN_MENU'>
            Open
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Item</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    const trigger = screen.getByTestId('trigger');
    expect(trigger.tagName).toBe('BUTTON');
    expect(trigger).toHaveAttribute('data-analytics-id', 'OPEN_MENU');
  });

  it('a consumer data-slot replaces menu-content, as on the Ark content', () => {
    render(
      <DropdownMenu defaultOpen data-testid='menu'>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent data-slot='own-menu'>
          <DropdownMenuItem>Item</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(screen.getByTestId('menu--content')).toHaveAttribute('data-slot', 'own-menu');
  });

  it('forwards data-analytics-id and verbatim payload to DropdownMenuItem', async () => {
    const payload = JSON.stringify({ feature: 'host', action: 'edit' });

    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            data-testid='item'
            data-analytics-id='MENU_ITEM_EDIT'
            data-analytics-props={payload}
          >
            Edit
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    const item = await screen.findByTestId('item');
    expect(item).toHaveAttribute('data-analytics-id', 'MENU_ITEM_EDIT');
    expect(item).toHaveAttribute('data-analytics-props', payload);
  });

  it('forwards data-analytics-id to DropdownMenuCheckboxItem', async () => {
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuCheckboxItem
            data-testid='checkbox-item'
            data-analytics-id='MENU_TOGGLE_HOSTS'
            checked
          >
            Show hosts
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    const item = await screen.findByTestId('checkbox-item');
    expect(item).toHaveAttribute('data-analytics-id', 'MENU_TOGGLE_HOSTS');
  });

  it('forwards data-analytics-id to DropdownMenuRadioItem and group', async () => {
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup
            value='asc'
            data-testid='group'
            data-analytics-id='MENU_SORT_GROUP'
          >
            <DropdownMenuRadioItem
              value='asc'
              data-testid='radio-asc'
              data-analytics-id='MENU_SORT_ASC'
            >
              Ascending
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem
              value='desc'
              data-testid='radio-desc'
              data-analytics-id='MENU_SORT_DESC'
            >
              Descending
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    const group = await screen.findByTestId('group');
    expect(group).toHaveAttribute('data-analytics-id', 'MENU_SORT_GROUP');

    const asc = screen.getByTestId('radio-asc');
    const desc = screen.getByTestId('radio-desc');
    expect(asc).toHaveAttribute('data-analytics-id', 'MENU_SORT_ASC');
    expect(desc).toHaveAttribute('data-analytics-id', 'MENU_SORT_DESC');
  });

  it('forwards data-analytics-id to a nested DropdownMenuTriggerItem', async () => {
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenu>
            <DropdownMenuTriggerItem
              data-testid='sub-trigger'
              data-analytics-id='MENU_OPEN_SUBMENU'
            >
              More
            </DropdownMenuTriggerItem>
            <DropdownMenuContent>
              <DropdownMenuItem>Sub item</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    const subTrigger = await screen.findByTestId('sub-trigger');
    expect(subTrigger).toHaveAttribute('data-analytics-id', 'MENU_OPEN_SUBMENU');
  });
});

describe('Handler composition', () => {
  it('consumer onSelect on DropdownMenuItem fires when item is selected', async () => {
    const onSelect = rs.fn();

    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem data-testid='item' onSelect={onSelect}>
            Edit
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    const item = await screen.findByTestId('item');
    await userEvent.click(item);

    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('an async onSelect closes the menu at once, with no pending item (DS)', async () => {
    // A Promise that never settles: the DS doesn't wait for it.
    const never = () => new Promise<void>(resolve => setTimeout(resolve, 60_000));
    const onOpenChange = rs.fn();
    render(
      <DropdownMenu defaultOpen onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem data-testid='item' onSelect={never}>
            Edit
          </DropdownMenuItem>
          <DropdownMenuCheckboxItem data-testid='check' checked={false} onSelect={never}>
            Pin
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(await screen.findByTestId('check'));
    expect(screen.getByTestId('check')).not.toHaveAttribute('aria-busy');
    await userEvent.click(screen.getByTestId('item'));
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  });
});

describe('Keyboard select clicks the item (Zag `clickHighlightedItem`)', () => {
  for (const search of [false, true]) {
    it(`Enter${search ? ' from DropdownMenuInput' : ''} fires the consumer onClick and document click capture`, async () => {
      const user = userEvent.setup();
      const onClick = rs.fn();
      const onSelect = rs.fn();
      const captured: (string | null)[] = [];
      const capture = (event: Event) =>
        captured.push(
          (event.target as Element)
            .closest('[data-analytics-id]')
            ?.getAttribute('data-analytics-id') ?? null,
        );
      document.addEventListener('click', capture, true);
      try {
        render(
          <DropdownMenu data-testid='menu'>
            <DropdownMenuTrigger>Open</DropdownMenuTrigger>
            <DropdownMenuContent>
              {search && <DropdownMenuInput data-testid='search' />}
              <DropdownMenuItem
                data-analytics-id='MENU_ITEM_EDIT'
                onClick={onClick}
                onSelect={onSelect}
              >
                Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>,
        );
        act(() => screen.getByTestId('menu--trigger').focus());
        await user.keyboard('{Enter}');
        await screen.findByTestId('menu--content');
        await frame();
        await user.keyboard('{Enter}');
        await waitFor(() => expect(onSelect).toHaveBeenCalledTimes(1));
      } finally {
        document.removeEventListener('click', capture, true);
      }
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(captured).toEqual(['MENU_ITEM_EDIT']);
    });
  }
});

describe('Interact outside', () => {
  it('keeps the menu open on outside interaction when closeOnInteractOutside is false', async () => {
    render(
      <DropdownMenu defaultOpen closeOnInteractOutside={false}>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem data-testid='item'>Edit</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    expect(await screen.findByTestId('item')).toBeVisible();

    await userEvent.click(document.body);

    expect(screen.getByTestId('item')).toBeVisible();
  });

  it('closes the menu on outside interaction by default', async () => {
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem data-testid='item'>Edit</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    expect(await screen.findByTestId('item')).toBeVisible();

    await userEvent.click(document.body);

    await waitFor(() => expect(screen.queryByTestId('item')).not.toBeInTheDocument());
  });
});

describe('Keyboard focus', () => {
  // Kept from the DS test, where Zag's tabbable check needed a layout; the kernel's doesn't.
  beforeEach(() => {
    rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
  });
  afterEach(() => {
    rs.restoreAllMocks();
  });

  const renderMenu = (onSelectB = rs.fn()) =>
    render(
      <DropdownMenu data-testid='menu'>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem value='a'>A</DropdownMenuItem>
          <DropdownMenuItem value='b' data-testid='item-b' onSelect={onSelectB}>
            B
          </DropdownMenuItem>
          <DropdownMenu>
            <DropdownMenuTriggerItem data-testid='sub-trigger'>More</DropdownMenuTriggerItem>
            <DropdownMenuContent data-testid='sub-content'>
              <DropdownMenuItem value='sub'>Sub item</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

  it('focuses the menu content when opened with Enter, then ArrowDown + Enter selects', async () => {
    const user = userEvent.setup();
    const onSelectB = rs.fn();
    renderMenu(onSelectB);

    screen.getByTestId('menu--trigger').focus();
    await user.keyboard('{Enter}');

    const content = await screen.findByTestId('menu--content');
    await waitFor(() => expect(document.activeElement).toBe(content));

    await user.keyboard('{ArrowDown}');
    expect(screen.getByTestId('item-b')).toHaveAttribute('data-highlighted');

    await user.keyboard('{Enter}');
    expect(onSelectB).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByTestId('menu--content')).not.toBeInTheDocument());
  });

  it('focuses the menu content when opened with ArrowDown', async () => {
    const user = userEvent.setup();
    renderMenu();

    screen.getByTestId('menu--trigger').focus();
    await user.keyboard('{ArrowDown}');

    const content = await screen.findByTestId('menu--content');
    await waitFor(() => expect(document.activeElement).toBe(content));
  });

  it('returns focus to the trigger on Escape', async () => {
    const user = userEvent.setup();
    renderMenu();

    const trigger = screen.getByTestId('menu--trigger');
    trigger.focus();
    await user.keyboard('{Enter}');
    const content = await screen.findByTestId('menu--content');
    await waitFor(() => expect(document.activeElement).toBe(content));

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByTestId('menu--content')).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });

  it('opens on mouse click', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByTestId('menu--trigger'));

    expect(await screen.findByTestId('menu--content')).toBeVisible();
  });

  it('still focuses a DropdownMenuInput when the menu opens', async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu data-testid='menu'>
        <DropdownMenuTrigger asChild>
          <Button>Open</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuInput data-testid='search' />
          <DropdownMenuItem value='a'>A</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    screen.getByTestId('menu--trigger').focus();
    await user.keyboard('{Enter}');

    const search = await screen.findByTestId('search');
    await waitFor(() => expect(document.activeElement).toBe(search));
  });

  it('moves focus into a nested submenu opened with ArrowRight', async () => {
    const user = userEvent.setup();
    renderMenu();

    screen.getByTestId('menu--trigger').focus();
    await user.keyboard('{Enter}');
    const content = await screen.findByTestId('menu--content');
    await waitFor(() => expect(document.activeElement).toBe(content));

    await user.keyboard('{End}');
    expect(screen.getByTestId('sub-trigger')).toHaveAttribute('data-highlighted');
    await user.keyboard('{ArrowRight}');

    const subContent = await screen.findByTestId('sub-content');
    await waitFor(() => expect(document.activeElement).toBe(subContent));
  });

  // The lab ScrollArea (tabStop false): an overflowing list adds no tab stop and moves no focus.
  const overflow = () => {
    const sizes = { scrollHeight: 600, clientHeight: 100, scrollWidth: 100, clientWidth: 100 };
    for (const [key, value] of Object.entries(sizes))
      rs.spyOn(Element.prototype, key as 'scrollHeight', 'get').mockReturnValue(value);
  };
  const openAndTab = async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <>
        <DropdownMenu data-testid='menu'>
          <DropdownMenuTrigger asChild>
            <Button>Open</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem value='a'>A</DropdownMenuItem>
            <DropdownMenuItem value='b'>B</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button data-testid='after'>After</Button>
      </>,
    );
    screen.getByTestId('menu--trigger').focus();
    await user.keyboard('{Enter}');
    const content = await screen.findByTestId('menu--content');
    await waitFor(() => expect(document.activeElement).toBe(content));
    const stops = [...content.querySelectorAll('[tabindex]')].filter(
      el => el.getAttribute('role') !== 'menuitem',
    );
    const overflowing = content.querySelector('[data-overflow-y]') !== null;
    await user.keyboard('{Tab}');
    const after = document.activeElement?.getAttribute('data-testid') ?? null;
    const open = screen.queryByTestId('menu--content') !== null;
    unmount();
    return { stops, overflowing, after, open };
  };

  it('an overflowing list: no viewport tab stop, initial focus and Tab unchanged', async () => {
    const fits = await openAndTab();
    overflow();
    const long = await openAndTab();
    expect(long.overflowing).toBe(true);
    expect(fits.overflowing).toBe(false);
    expect(long.stops).toEqual([]);
    expect({ after: long.after, open: long.open }).toEqual({ after: fits.after, open: fits.open });
  });
});

describe('Search input (Review Focus 4)', () => {
  it('typing in DropdownMenuInput fills it and leaves the highlight', async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu data-testid='menu'>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuInput data-testid='search' />
          <DropdownMenuItem>Alpha</DropdownMenuItem>
          <DropdownMenuItem>Beta</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const highlighted = () => document.querySelector('[data-highlighted]')?.textContent;
    act(() => screen.getByTestId('menu--trigger').focus());
    await user.keyboard('{Enter}');
    const search = await screen.findByTestId<HTMLInputElement>('search');
    await waitFor(() => expect(document.activeElement).toBe(search));
    expect(highlighted()).toBe('Alpha');

    // Letters (a "b" would be typeahead for Beta), Space and the caret keys stay with the field.
    await user.keyboard('a b{ArrowLeft}{Home}{End}');
    expect(search.value).toBe('a b');
    expect(highlighted()).toBe('Alpha');

    await user.keyboard('{ArrowDown}');
    expect(highlighted()).toBe('Beta');
    expect(document.activeElement).toBe(search);
    await user.keyboard('{ArrowUp}');
    expect(highlighted()).toBe('Alpha');
  });
});

describe('Props', () => {
  it('pins the public props, with no third-party type', () => {
    type Pins = [
      Equals<DropdownMenuProps['open'], boolean | undefined>,
      Equals<DropdownMenuProps['defaultOpen'], boolean | undefined>,
      Equals<
        DropdownMenuProps['onOpenChange'],
        ((open: boolean, details: DropdownMenuOpenChangeDetails) => void) | undefined
      >,
      Equals<DropdownMenuOpenChangeDetails, ChangeDetails<DropdownMenuOpenChangeReason>>,
      // Every word a setOpen / closeChain sender in menuPrimitive passes; the api's no-reason
      // `imperative` default is not reachable from the lab (R203).
      Equals<
        DropdownMenuOpenChangeReason,
        | 'trigger-press'
        | 'item-press'
        | 'escape-key'
        | 'outside-press'
        | 'focus-out'
        | 'trigger-hover'
        | 'submenu-switch'
        | 'parent-close'
      >,
      Equals<
        DropdownMenuProps['onHighlightChange'],
        ((value: string | null, details: DropdownMenuHighlightChangeDetails) => void) | undefined
      >,
      Equals<DropdownMenuHighlightChangeDetails, ChangeDetails<DropdownMenuHighlightChangeReason>>,
      // Every word a highlight( sender in menuPrimitive passes (R221).
      Equals<DropdownMenuHighlightChangeReason, 'item-hover' | 'list-navigation' | 'close'>,
      Equals<DropdownMenuProps['positioning'], PositionOptions | undefined>,
      Equals<DropdownMenuProps['highlightedValue'], string | null | undefined>,
      Equals<DropdownMenuProps['defaultHighlightedValue'], string | null | undefined>,
      Equals<DropdownMenuProps['anchorPoint'], { x: number; y: number } | undefined>,
      Equals<Extract<keyof DropdownMenuProps, 'modal'>, never>,
      Equals<DropdownMenuProps['closeOnSelect'], boolean | undefined>,
      Equals<DropdownMenuProps['closeOnInteractOutside'], boolean | undefined>,
      Equals<DropdownMenuProps['data-testid'], string | undefined>,
      Equals<'ids' | 'onRequestDismiss' extends keyof DropdownMenuProps ? true : false, false>,
      Equals<DropdownMenuTriggerProps['ref'], Ref<HTMLButtonElement> | undefined>,
      Equals<DropdownMenuTriggerProps['value'], string | undefined>,
      Equals<DropdownMenuContextTriggerProps['ref'], Ref<HTMLButtonElement> | undefined>,
      // The kernel owns these ids (a consumer `id` throws in dev), as lab Popover.
      Equals<'id' extends keyof DropdownMenuTriggerProps ? true : false, false>,
      Equals<'id' extends keyof DropdownMenuContextTriggerProps ? true : false, false>,
      Equals<'id' extends keyof DropdownMenuTriggerItemProps ? true : false, false>,
      Equals<'id' extends keyof ComponentProps<typeof DropdownMenuContent> ? true : false, false>,
      Equals<
        DropdownMenuItemProps['onSelect'],
        ((details: DropdownMenuItemSelectDetails) => void) | undefined
      >,
      Equals<
        DropdownMenuRadioItemProps['onSelect'],
        ((details: DropdownMenuItemSelectDetails) => void) | undefined
      >,
      Equals<
        DropdownMenuCheckboxItemProps['onSelect'],
        ((details: DropdownMenuItemSelectDetails) => void) | undefined
      >,
      Equals<DropdownMenuItemSelectDetails, ChangeDetails<'item-press'>>,
      Equals<DropdownMenuItemProps['value'], string | undefined>,
      Equals<DropdownMenuItemProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<DropdownMenuCheckboxItemProps['checked'], boolean>,
      Equals<
        DropdownMenuCheckboxItemProps['onCheckedChange'],
        | ((checked: boolean, details: DropdownMenuCheckboxItemCheckedChangeDetails) => void)
        | undefined
      >,
      Equals<
        DropdownMenuCheckboxItemCheckedChangeDetails,
        ChangeDetails<DropdownMenuCheckboxItemCheckedChangeReason>
      >,
      Equals<DropdownMenuCheckboxItemCheckedChangeReason, 'item-press'>,
      Equals<
        DropdownMenuRadioGroupProps['onValueChange'],
        ((value: string, details: DropdownMenuRadioGroupValueChangeDetails) => void) | undefined
      >,
      Equals<
        DropdownMenuRadioGroupValueChangeDetails,
        ChangeDetails<DropdownMenuRadioGroupValueChangeReason>
      >,
      Equals<DropdownMenuRadioGroupValueChangeReason, 'item-press'>,
      // X7: every part has a Props type.
      Equals<DropdownMenuContentProps, ComponentProps<typeof DropdownMenuContent>>,
      Equals<DropdownMenuFooterProps, ComponentProps<typeof Lab.DropdownMenuFooter>>,
      Equals<DropdownMenuGroupProps, ComponentProps<typeof Lab.DropdownMenuGroup>>,
      Equals<DropdownMenuInputProps, ComponentProps<typeof DropdownMenuInput>>,
      Equals<DropdownMenuItemContentProps, ComponentProps<typeof Lab.DropdownMenuItemContent>>,
      Equals<
        DropdownMenuItemDescriptionProps,
        ComponentProps<typeof Lab.DropdownMenuItemDescription>
      >,
      Equals<DropdownMenuItemIconProps, ComponentProps<typeof Lab.DropdownMenuItemIcon>>,
      Equals<DropdownMenuItemIndicatorProps, ComponentProps<typeof Lab.DropdownMenuItemIndicator>>,
      Equals<DropdownMenuItemTextProps, ComponentProps<typeof Lab.DropdownMenuItemText>>,
      Equals<DropdownMenuShortcutProps, ComponentProps<typeof Lab.DropdownMenuShortcut>>,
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
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(pins.every(Boolean)).toBe(true);
  });
});

describe('dropdown-menu-api', () => {
  it('the unkeyed details names and modal are gone', () => {
    // @ts-expect-error DropdownMenuChangeDetails → DropdownMenuOpenChangeDetails
    type Gone1 = import('./index').DropdownMenuChangeDetails;
    // @ts-expect-error DropdownMenuHighlightDetails → DropdownMenuHighlightChangeDetails
    type Gone2 = import('./index').DropdownMenuHighlightDetails;
    // @ts-expect-error DropdownMenuRadioGroupChangeDetails → DropdownMenuRadioGroupValueChangeDetails
    type Gone3 = import('./index').DropdownMenuRadioGroupChangeDetails;
    const gone: Gone1 | Gone2 | Gone3 | undefined = undefined;
    expect(gone).toBeUndefined();
    // @ts-expect-error `modal` removed (it did nothing)
    const el = <DropdownMenu modal>{null}</DropdownMenu>;
    expect(el).toBeTruthy();
  });

  it('highlightedValue={null} is controlled: the parent keeps nothing highlighted (R206)', async () => {
    const onHighlightChange = rs.fn();
    render(
      <DropdownMenu defaultOpen highlightedValue={null} onHighlightChange={onHighlightChange}>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem value='a' data-testid='item-a'>
            A
          </DropdownMenuItem>
          <DropdownMenuItem value='b' data-testid='item-b'>
            B
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.hover(screen.getByTestId('item-a'));
    expect(onHighlightChange).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({ reason: 'item-hover' }),
    );
    expect(screen.getByTestId('item-a')).not.toHaveAttribute('data-highlighted');
    expect(screen.getByTestId('item-b')).not.toHaveAttribute('data-highlighted');
  });

  it('defaultHighlightedValue opens with that item highlighted (R206)', async () => {
    render(
      <DropdownMenu defaultOpen defaultHighlightedValue='b'>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem value='a' data-testid='item-a'>
            A
          </DropdownMenuItem>
          <DropdownMenuItem value='b' data-testid='item-b'>
            B
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await frame();
    expect(screen.getByTestId('item-b')).toHaveAttribute('data-highlighted');
    expect(screen.getByTestId('item-a')).not.toHaveAttribute('data-highlighted');
  });

  it('item onSelect gets details with item-press and the event', async () => {
    const onSelect = rs.fn();
    const onRadioSelect = rs.fn();
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem value='a' data-testid='item-a' onSelect={onSelect}>
            A
          </DropdownMenuItem>
          <DropdownMenuRadioGroup value='x'>
            <DropdownMenuRadioItem value='y' data-testid='radio-y' onSelect={onRadioSelect}>
              Y
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(screen.getByTestId('radio-y'));
    expect(onRadioSelect).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'item-press', event: expect.any(Event) }),
    );
    await userEvent.click(screen.getByTestId('item-a'));
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'item-press', event: expect.any(Event) }),
    );
  });

  it('checkbox item onCheckedChange gets its own details, not the onSelect ones', async () => {
    const onCheckedChange = rs.fn();
    const onSelect = rs.fn();
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuCheckboxItem
            checked={false}
            data-testid='bold'
            onCheckedChange={onCheckedChange}
            onSelect={onSelect}
          >
            Bold
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(screen.getByTestId('bold'));
    expect(onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'item-press', event: expect.any(Event) }),
    );
    expect(onCheckedChange.mock.calls[0]?.[1]).not.toBe(onSelect.mock.calls[0]?.[0]);
  });
});

// Each components/DropdownMenu story's markup, built from either kit and opened.
type Kit = typeof Lab | typeof Ark;
const shortcut = (key: string) => (
  <Lab.DropdownMenuShortcut>
    <KbdGroup>
      <Kbd>⌘</Kbd>
      <Kbd>{key}</Kbd>
    </KbdGroup>
  </Lab.DropdownMenuShortcut>
);
const trigger = (K: Kit, label = 'Open') => (
  <K.DropdownMenuTrigger asChild>
    <Button variant='outline' color='neutral'>
      {label}
    </Button>
  </K.DropdownMenuTrigger>
);
const account = (K: Kit) => (
  <K.DropdownMenuContent>
    <K.DropdownMenuLabel>My Account</K.DropdownMenuLabel>
    <K.DropdownMenuGroup>
      <K.DropdownMenuItem>Profile{shortcut('P')}</K.DropdownMenuItem>
      <K.DropdownMenuItem>Billing{shortcut('B')}</K.DropdownMenuItem>
    </K.DropdownMenuGroup>
    <K.DropdownMenuSeparator />
    <K.DropdownMenuGroup>
      <K.DropdownMenuItem>Team</K.DropdownMenuItem>
      <K.DropdownMenu>
        <K.DropdownMenuTriggerItem>Invite users</K.DropdownMenuTriggerItem>
        <K.DropdownMenuContent>
          <K.DropdownMenuItem>Email</K.DropdownMenuItem>
        </K.DropdownMenuContent>
      </K.DropdownMenu>
    </K.DropdownMenuGroup>
    <K.DropdownMenuSeparator />
    <K.DropdownMenuItem disabled>API</K.DropdownMenuItem>
    <K.DropdownMenuItem variant='destructive'>Log out{shortcut('Q')}</K.DropdownMenuItem>
  </K.DropdownMenuContent>
);
const widgets = (K: Kit, icons: boolean, descriptions: boolean) => (
  <K.DropdownMenuContent>
    {[
      ['Bar-volume chart', <LayoutTemplate key='i' />],
      ['Attacks heat-map', <Earth key='i' />],
    ].map(([label, icon]) => (
      <K.DropdownMenuItem key={String(label)}>
        {icons ? <K.DropdownMenuItemIcon>{icon}</K.DropdownMenuItemIcon> : null}
        <K.DropdownMenuItemContent>
          <K.DropdownMenuItemText>{label}</K.DropdownMenuItemText>
          {descriptions ? (
            <K.DropdownMenuItemDescription>Description</K.DropdownMenuItemDescription>
          ) : null}
        </K.DropdownMenuItemContent>
        {shortcut('Q')}
      </K.DropdownMenuItem>
    ))}
    <K.DropdownMenuSeparator />
    <K.DropdownMenuItem variant='brand'>
      <CirclePlus />
      <K.DropdownMenuItemText>Request custom widget</K.DropdownMenuItemText>
    </K.DropdownMenuItem>
  </K.DropdownMenuContent>
);
const stories: Record<string, (K: Kit) => ReactElement> = {
  Basic: K => (
    <K.DropdownMenu open data-testid='dropdown-menu'>
      {trigger(K)}
      {account(K)}
    </K.DropdownMenu>
  ),
  Context: K => (
    <K.DropdownMenu open>
      <K.DropdownMenuContextTrigger asChild>
        <div className='flex items-center justify-center w-300 h-192 border'>Right click here</div>
      </K.DropdownMenuContextTrigger>
      {account(K)}
    </K.DropdownMenu>
  ),
  WithDescriptions: K => (
    <K.DropdownMenu open>
      {trigger(K, 'Add Widget')}
      {widgets(K, false, true)}
    </K.DropdownMenu>
  ),
  WithIcons: K => (
    <K.DropdownMenu open>
      {trigger(K, 'Add Widget')}
      {widgets(K, true, false)}
    </K.DropdownMenu>
  ),
  WithDescriptionAndIcons: K => (
    <K.DropdownMenu open>
      {trigger(K, 'Add Widget')}
      {widgets(K, true, true)}
    </K.DropdownMenu>
  ),
  WithAgents: K => (
    <K.DropdownMenu open data-testid='dropdown-menu'>
      {trigger(K, 'Assign to')}
      <K.DropdownMenuContent>
        <K.DropdownMenuItem>
          <K.DropdownMenuItemIcon>
            <Plus />
          </K.DropdownMenuItemIcon>
          <K.DropdownMenuItemText>Radar</K.DropdownMenuItemText>
        </K.DropdownMenuItem>
      </K.DropdownMenuContent>
    </K.DropdownMenu>
  ),
  WithFooter: K => (
    <K.DropdownMenu open>
      {trigger(K)}
      <K.DropdownMenuContent>
        <K.DropdownMenuItem>Profile</K.DropdownMenuItem>
        <K.DropdownMenuItem>Billing</K.DropdownMenuItem>
        <K.DropdownMenuFooter>
          <span>to navigate</span>
        </K.DropdownMenuFooter>
      </K.DropdownMenuContent>
    </K.DropdownMenu>
  ),
  WithCheckboxItems: K => (
    <K.DropdownMenu open data-testid='dropdown-menu'>
      {trigger(K, 'Text style')}
      <K.DropdownMenuContent>
        <K.DropdownMenuLabel>Text style</K.DropdownMenuLabel>
        <K.DropdownMenuCheckboxItem checked>Bold</K.DropdownMenuCheckboxItem>
        <K.DropdownMenuCheckboxItem checked={false}>Italic</K.DropdownMenuCheckboxItem>
        <K.DropdownMenuCheckboxItem checked={false} disabled>
          Strikethrough
        </K.DropdownMenuCheckboxItem>
      </K.DropdownMenuContent>
    </K.DropdownMenu>
  ),
  WithRadioGroup: K => (
    <K.DropdownMenu open data-testid='dropdown-menu'>
      {trigger(K, 'View mode')}
      <K.DropdownMenuContent>
        <K.DropdownMenuLabel>View mode</K.DropdownMenuLabel>
        <K.DropdownMenuRadioGroup value='list'>
          <K.DropdownMenuRadioItem value='list'>List</K.DropdownMenuRadioItem>
          <K.DropdownMenuRadioItem value='grid'>Grid</K.DropdownMenuRadioItem>
          <K.DropdownMenuRadioItem value='compact' disabled>
            Compact
          </K.DropdownMenuRadioItem>
        </K.DropdownMenuRadioGroup>
      </K.DropdownMenuContent>
    </K.DropdownMenu>
  ),
  WithMixedSelectionItems: K => (
    <K.DropdownMenu open data-testid='dropdown-menu'>
      {trigger(K, 'Editor settings')}
      <K.DropdownMenuContent>
        <K.DropdownMenuLabel>Text style</K.DropdownMenuLabel>
        <K.DropdownMenuCheckboxItem checked>Bold</K.DropdownMenuCheckboxItem>
        <K.DropdownMenuSeparator />
        <K.DropdownMenuRadioGroup value='list'>
          <K.DropdownMenuRadioItem value='list'>List</K.DropdownMenuRadioItem>
          <K.DropdownMenuRadioItem value='grid'>Grid</K.DropdownMenuRadioItem>
        </K.DropdownMenuRadioGroup>
        <K.DropdownMenuSeparator />
        <K.DropdownMenuItem variant='destructive'>Reset to defaults</K.DropdownMenuItem>
      </K.DropdownMenuContent>
    </K.DropdownMenu>
  ),
  // Not a DS story: the search input (Table settings menu) and a trigger without asChild.
  WithSearch: K => (
    <K.DropdownMenu open data-testid='dropdown-menu'>
      <K.DropdownMenuTrigger>
        <span>Columns</span>
      </K.DropdownMenuTrigger>
      <K.DropdownMenuContent>
        <K.DropdownMenuInput placeholder='Search' />
        <K.DropdownMenuItem>Alpha</K.DropdownMenuItem>
      </K.DropdownMenuContent>
    </K.DropdownMenu>
  ),
};

// What the lab draws another way than Ark (see API.md → Look):
// - Ark's checkbox and radio items are `data-part=item`; the kernel names their slots apart. Ark's
//   trigger item reads `data-part=trigger` until its parent menu links it (after the first commit).
// - The scroll area is the lab ScrollArea (see lab/components/ScrollArea/API.md): Zag's inline geometry and
//   the theme's hidden native bar as classes, the DS visibility rules on child combinators (O6),
//   the DS inline `position: static` as `static`. Zag renders the corner `visible` before its first
//   measure (never in jsdom); the lab writes it on the first measure.
const scrollArea = scrollAreaParity({ position: 'static' });
const MENU_PARITY = {
  aliases: {
    'menu-checkbox-item': 'menu-item',
    'menu-radio-item': 'menu-item',
    'menu-trigger-item': 'menu-trigger',
  },
  classAliases: scrollArea.classAliases,
  labOnlyClasses: scrollArea.labOnlyClasses,
  ignoreAttrs: { 'scroll-area-corner': ['data-state'] },
};

describe('Look parity with components/DropdownMenu (each story, open)', () => {
  it('the content drops exactly the viewport part token from dropdownMenuClassNames', () => {
    const token = '[&_[data-part=viewport]]:overscroll-none';
    const ark = dropdownMenuClassNames.split(' ');
    expect(ark).toContain(token);
    expect(contentClassNames.split(' ')).toEqual(ark.filter(t => t !== token));
  });

  for (const [name, story] of Object.entries(stories)) {
    it(`${name}: trigger, content, scroll area and every item look the same`, async () => {
      expect(await lookParity(story(Lab), story(Ark), MENU_PARITY)).toBe('');
    });
  }
});

describe('Behavior', () => {
  it('passes checkPattern menu', async () => {
    const { container } = render(
      <div>
        <DropdownMenu data-testid='menu'>
          <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuItem>GitHub</DropdownMenuItem>
            <DropdownMenuItem disabled>API</DropdownMenuItem>
            <DropdownMenuItem>Log out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>,
    );
    act(() => screen.getByTestId('menu--trigger').focus());
    await userEvent.keyboard('{Enter}');
    await frame();
    await checkPattern(container.firstElementChild as Element, 'menu', { act });
  });

  it('defaults: the root sits bottom-start, a submenu right-start; positioning replaces them', async () => {
    const sides = async (positioning?: PositionOptions) => {
      const { unmount } = render(
        <DropdownMenu open positioning={positioning} data-testid='m'>
          <DropdownMenuTrigger>Open</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenu open>
              <DropdownMenuTriggerItem>More</DropdownMenuTriggerItem>
              <DropdownMenuContent data-testid='sub'>
                <DropdownMenuItem>Sub</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </DropdownMenuContent>
        </DropdownMenu>,
      );
      const placement = (testId: string) => {
        const el = screen.getByTestId(testId);
        return `${el.getAttribute('data-side')}-${el.getAttribute('data-align')}`;
      };
      let found: string[] = [];
      await waitFor(() => {
        found = [placement('m--content'), placement('sub')];
        expect(found).not.toContain('null-null');
      });
      unmount();
      return found;
    };
    // jsdom has no viewport, so flip has room nowhere; give it one.
    const width = rs.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
    const height = rs.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
    try {
      expect(await sides()).toEqual(['bottom-start', 'right-start']);
      expect(await sides({ placement: 'right' })).toEqual(['right-center', 'right-start']);
    } finally {
      width.mockRestore();
      height.mockRestore();
    }
  });

  it('onOpenChange(open, details): details.cancel() keeps it closed; onHighlightChange reports the reason', async () => {
    const onOpenChange = rs.fn((_open: boolean, details: DropdownMenuOpenChangeDetails) =>
      details.cancel(),
    );
    const onHighlightChange = rs.fn();
    const { rerender } = render(
      <DropdownMenu onOpenChange={onOpenChange} data-testid='m'>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem value='a'>A</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(screen.getByTestId('m--trigger'));
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'trigger-press' }),
    );
    expect(screen.queryByRole('menu')).toBe(null);
    rerender(
      <DropdownMenu onHighlightChange={onHighlightChange} data-testid='m'>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem value='a'>A</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    act(() => screen.getByTestId('m--trigger').focus());
    await userEvent.keyboard('{ArrowDown}');
    await frame();
    expect(onHighlightChange).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
  });

  it('closing clears the highlight with close, not imperative (R221)', async () => {
    const onHighlightChange = rs.fn();
    render(
      <DropdownMenu onHighlightChange={onHighlightChange} data-testid='m'>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem value='a' data-testid='item-a'>
            A
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(screen.getByTestId('m--trigger'));
    await userEvent.hover(screen.getByTestId('item-a'));
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      'a',
      expect.objectContaining({ reason: 'item-hover' }),
    );
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBe(null);
    expect(onHighlightChange).toHaveBeenLastCalledWith(
      null,
      expect.objectContaining({ reason: 'close' }),
    );
  });

  it('a radio group reports the chosen value; checkbox and radio items keep the menu open', async () => {
    const onValueChange = rs.fn();
    const onCheckedChange = rs.fn();
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuCheckboxItem checked={false} onCheckedChange={onCheckedChange}>
            Bold
          </DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup value='list' onValueChange={onValueChange}>
            <DropdownMenuRadioItem value='list'>List</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value='grid'>Grid</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(screen.getByRole('menuitemcheckbox'));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Grid' }));
    expect(onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(onValueChange).toHaveBeenCalledWith(
      'grid',
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('radio group onValueChange(value, details): details.cancel() keeps the old value', async () => {
    const onValueChange = rs.fn(
      (_value: string, details: DropdownMenuRadioGroupValueChangeDetails) => details.cancel(),
    );
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup onValueChange={onValueChange}>
            <DropdownMenuRadioItem value='list'>List</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value='grid'>Grid</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const grid = screen.getByRole('menuitemradio', { name: 'Grid' });
    await userEvent.click(grid);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(grid).toHaveAttribute('aria-checked', 'false');
  });

  it('lazyMount: no content node before the first open', async () => {
    render(
      <DropdownMenu data-testid='m'>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>A</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(screen.queryByTestId('m--content')).toBe(null);
    expect(screen.queryByTestId('m--positioner')).toBe(null);
    await userEvent.click(screen.getByTestId('m--trigger'));
    expect(screen.getByTestId('m--content')).toBeInTheDocument();
    expect(screen.getByTestId('m--positioner')).toContainElement(screen.getByTestId('m--content'));
  });

  it('typeahead reaches a checkbox item given no value (Ark matches its generated id: a bug)', async () => {
    const user = userEvent.setup();
    render(
      <DropdownMenu data-testid='m'>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuCheckboxItem checked={false}>Bold</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem checked={false}>Italic</DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    act(() => screen.getByTestId('m--trigger').focus());
    await user.keyboard('{Enter}');
    await screen.findByTestId('m--content');
    await frame();
    await user.keyboard('i');
    expect(screen.getByRole('menuitemcheckbox', { name: 'Italic' })).toHaveAttribute(
      'data-highlighted',
    );
  });

  it('a trigger without asChild puts data-state on its child, as the DS trigger does', async () => {
    render(
      <DropdownMenu data-testid='m'>
        <DropdownMenuTrigger>
          <span data-testid='label'>Open</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>A</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(screen.getByTestId('label')).toHaveAttribute('data-state', 'closed');
    await userEvent.click(screen.getByTestId('m--trigger'));
    expect(screen.getByTestId('label')).toHaveAttribute('data-state', 'open');
  });

  it('a right click on the context trigger opens the menu at the pointer', async () => {
    render(
      <DropdownMenu data-testid='m'>
        <DropdownMenuContextTrigger>Area</DropdownMenuContextTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>A</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    const area = screen.getByTestId('m--context-trigger');
    expect(area.tagName).toBe('BUTTON');
    fireEvent.contextMenu(area, { clientX: 430, clientY: 364 });
    await frame();
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menu').parentElement?.style.getPropertyValue('--x')).toBe('430px');
  });

  it('a lab Tooltip in an item nests in the menu layer (LayerParentContext)', async () => {
    render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            <Tooltip openDelay={0}>
              <TooltipTrigger asChild>
                <span>Copy</span>
              </TooltipTrigger>
              <TooltipContent>Copies the link</TooltipContent>
            </Tooltip>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await frame();
    const menuLayer = topLayer();
    expect(menuLayer?.preset).toBe('popover');
    await userEvent.hover(screen.getByText('Copy'));
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBe(null));
    expect(topLayer()?.preset).toBe('tooltip');
    expect(menuLayer?.contains(screen.getByRole('tooltip'))).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).toBe(null);
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });
});

describe('Keyboard reveal (R98, a DS difference: Zag does not scroll)', () => {
  it('keyboard reveal in a long menu', async () => {
    // A 100 px high scroller of 30 px items; only it scrolls (the viewport's `overflow-auto`).
    const proto = HTMLElement.prototype;
    const saved = {
      scrollHeight: Object.getOwnPropertyDescriptor(Element.prototype, 'scrollHeight'),
      clientHeight: Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight'),
      scrollTop: Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop'),
      rect: proto.getBoundingClientRect,
    };
    const tops = new WeakMap<Element, number>();
    const rect = (top: number, height: number) => new DOMRect(0, top, 200, height);
    const scroller = (el: Element) => el.closest('.overflow-auto');
    Object.defineProperties(proto, {
      scrollHeight: { configurable: true, get: () => 600 },
      clientHeight: { configurable: true, get: () => 100 },
      scrollTop: {
        configurable: true,
        get(this: Element) {
          return tops.get(this) ?? 0;
        },
        set(this: Element, top: number) {
          tops.set(this, top);
        },
      },
    });
    proto.getBoundingClientRect = function (this: HTMLElement) {
      if (this.classList.contains('overflow-auto')) return rect(0, 100);
      const box = scroller(this);
      if (this.getAttribute('role') !== 'menuitem' || !box) return rect(0, 0);
      const index = [...box.querySelectorAll('[role=menuitem]')].indexOf(this);
      return rect(index * 30 - (tops.get(box) ?? 0), 30);
    };
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.textContent = '.overflow-auto { overflow-y: auto; }';
    try {
      const user = userEvent.setup();
      const values = Array.from({ length: 20 }, (_, i) => `item-${i}`);
      render(
        <DropdownMenu data-testid='menu'>
          <DropdownMenuTrigger asChild>
            <Button>Open</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {values.map(value => (
              <DropdownMenuItem key={value} value={value} data-testid={value}>
                {value}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>,
      );
      screen.getByTestId('menu--trigger').focus();
      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(screen.getByTestId('item-0')).toHaveAttribute('data-highlighted'));
      const box = scroller(screen.getByTestId('item-0'))!;
      expect(box.scrollTop).toBe(0);
      await user.keyboard('{End}');
      expect(screen.getByTestId('item-19')).toHaveAttribute('data-highlighted');
      expect(box.scrollTop).toBe(500);
      await user.keyboard('{Home}');
      expect(box.scrollTop).toBe(0);
      // A pointer highlight does not scroll.
      fireEvent.pointerMove(screen.getByTestId('item-19'), { pointerType: 'mouse' });
      expect(screen.getByTestId('item-19')).toHaveAttribute('data-highlighted');
      expect(box.scrollTop).toBe(0);
    } finally {
      for (const key of ['scrollHeight', 'clientHeight', 'scrollTop'] as const) {
        delete (proto as unknown as Record<string, unknown>)[key];
        const descriptor = saved[key];
        if (descriptor) Object.defineProperty(Element.prototype, key, descriptor);
      }
      proto.getBoundingClientRect = saved.rect;
      sheet.remove();
    }
  });
});

describe('Logical parent close (step 10, R149)', () => {
  it('closes with parent-close when its kernel dialog-preset parent layer is removed', async () => {
    const { layer, wrap } = parentLayer();
    const onOpenChange = rs.fn();
    render(
      wrap(
        <DropdownMenu defaultOpen onOpenChange={onOpenChange}>
          <DropdownMenuTrigger>Open</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Edit</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>,
      ),
    );
    await waitFor(() => expect(screen.getByRole('menu')).toBeInTheDocument());
    act(() => layer.remove());
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'parent-close' }),
    );
  });
});

describe('Data (L2-02, R329)', () => {
  const parts = {
    Item: DropdownMenuItem,
    Group: DropdownMenuGroup,
    GroupLabel: DropdownMenuLabel,
    Separator: DropdownMenuSeparator,
    CheckboxItem: DropdownMenuCheckboxItem,
    RadioGroup: DropdownMenuRadioGroup,
    RadioItem: DropdownMenuRadioItem,
    TriggerItem: DropdownMenuTriggerItem,
    Root: DropdownMenu,
    Content: DropdownMenuContent,
  };
  const destructive = (entry: MenuData[number]) =>
    typeof entry === 'object' && 'destructive' in entry && entry.destructive
      ? { variant: 'destructive' }
      : {};

  const menu = (
    checked: boolean | undefined,
    onCheckedChange?: (value: string, checked: boolean) => void,
  ) => {
    const items: MenuData = [
      {
        type: 'group',
        label: 'File',
        items: ['open', { value: 'delete', label: 'Delete', destructive: true, shortcut: 'Mod+D' }],
      },
      { type: 'separator' },
      { type: 'checkbox', value: 'wrap', label: 'Wrap' },
      { type: 'checkbox', value: 'bold', label: 'Bold', checked },
      {
        type: 'radio-group',
        name: 'sort',
        label: 'Sort',
        defaultValue: 'name',
        items: [
          { value: 'name', label: 'Name' },
          { value: 'date', label: 'Date' },
        ],
      },
      { type: 'submenu', label: 'Share', items: ['email'] },
    ];
    return (
      <DropdownMenu defaultOpen data-testid='data-menu'>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <MenuItems
            items={items}
            parts={parts}
            itemProps={destructive}
            onCheckedChange={onCheckedChange}
          />
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  it('MenuItems renders data with the lab parts', async () => {
    const onCheckedChange = rs.fn();
    const view = render(menu(false, onCheckedChange));
    await frame();
    // The group and the radio group.
    const [group, radioGroup] = screen.getAllByRole('group');
    expect(group).toContainElement(screen.getByRole('menuitem', { name: 'open' }));
    expect(radioGroup).toContainElement(screen.getByRole('menuitemradio', { name: 'Name' }));
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveClass(
      ...dropdownMenuItemVariants({ variant: 'destructive', inset: false }).split(' '),
    );
    expect(screen.getByRole('separator')).toBeInTheDocument();

    // The uncontrolled checkbox toggles.
    const wrap = screen.getByRole('menuitemcheckbox', { name: 'Wrap' });
    expect(wrap).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(wrap);
    expect(screen.getByRole('menuitemcheckbox', { name: 'Wrap' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(onCheckedChange).toHaveBeenLastCalledWith('wrap', true);

    // A controlled one toggles through onCheckedChange.
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Bold' }));
    expect(onCheckedChange).toHaveBeenLastCalledWith('bold', true);
    expect(screen.getByRole('menuitemcheckbox', { name: 'Bold' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    view.rerender(menu(true, onCheckedChange));
    expect(screen.getByRole('menuitemcheckbox', { name: 'Bold' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    // The radio group.
    expect(screen.getByRole('menuitemradio', { name: 'Name' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Date' }));
    expect(screen.getByRole('menuitemradio', { name: 'Date' })).toHaveAttribute(
      'aria-checked',
      'true',
    );

    // The submenu.
    const share = screen.getByRole('menuitem', { name: 'Share' });
    expect(share).toHaveAttribute('aria-haspopup', 'menu');
    await userEvent.click(share);
    await frame();
    expect(await screen.findByRole('menuitem', { name: 'email' })).toBeInTheDocument();

    const attributes = [...document.querySelectorAll('[role^="menu"], [role="group"]')].flatMap(
      el => el.getAttributeNames(),
    );
    expect(attributes.filter(name => /^(name|destructive|shortcut|keywords)$/.test(name))).toEqual(
      [],
    );
  });
});
