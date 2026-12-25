// Ported from components/SegmentedControl/SegmentedControl.test.tsx: all eight scenarios, none
// dropped (none asserts Zag internals). Three follow the lab API on purpose (spec §5.6 rule 6):
// consumer data-* attributes land on the <input> (the interactive node), no longer on the
// <label>, so "forwards data-analytics-id to each item <label>" asserts each input, "forwards
// data-analytics-props JSON payload verbatim" reads it there, and "does not strand
// data-analytics-id on the hidden <input>" becomes "lands data-analytics-id on the input, not on
// the label". The rest pins the lab API, look parity with every components/SegmentedControl story,
// the pattern check, the keyboard and the form behavior.

import type { ReactElement, Ref } from 'react';
import { createRef, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { checkPattern, patternProblems } from '@wallarm-org/behaviors/testing';

import { Field, FieldDescription, FieldLabel } from '../../../components/Field';
import { NumericBadge } from '../../../components/NumericBadge';
import {
  type SegmentedControlButtonProps as ArkButtonProps,
  SegmentedControl as ArkSegmentedControl,
  SegmentedControlItem as ArkSegmentedControlItem,
  type SegmentedControlSeparatorProps as ArkSeparatorProps,
  segmentedControlIndicatorClassNames,
} from '../../../components/SegmentedControl';
import * as ArkStories from '../../../components/SegmentedControl/SegmentedControl.stories';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/Tooltip';
import {
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Ellipsis,
  Home,
  Info,
  Search,
  SlidersHorizontal,
} from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { cn } from '../../../utils/cn';
import { byTestId, defined, ofType, query } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../DropdownMenu';
import { OverflowList } from '../OverflowList';
import {
  SegmentedControl,
  SegmentedControlButton,
  type SegmentedControlButtonProps,
  SegmentedControlItem,
  type SegmentedControlItemProps,
  type SegmentedControlProps,
  SegmentedControlSeparator,
  type SegmentedControlSeparatorProps,
  type SegmentedControlValueChangeDetails,
  type SegmentedControlValueChangeReason,
} from './index';

const radio = (name: string) => screen.getByRole('radio', { name });
const checkedValues = () =>
  [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
    .filter(input => input.checked)
    .map(input => input.value);

const renderSegmentedControl = () =>
  render(
    <SegmentedControl defaultValue='list'>
      <SegmentedControlItem value='list' data-testid='item-list' data-analytics-id='VIEW_LIST'>
        List
      </SegmentedControlItem>
      <SegmentedControlItem value='grid' data-testid='item-grid' data-analytics-id='VIEW_GRID'>
        Grid
      </SegmentedControlItem>
    </SegmentedControl>,
  );

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to each item <input> (the interactive node) inside its <label>', () => {
    renderSegmentedControl();

    expect(screen.getByTestId('item-list').tagName).toBe('LABEL');
    expect(screen.getByTestId('item-list--input')).toBe(radio('List'));
    expect(radio('List')).toHaveAttribute('data-analytics-id', 'VIEW_LIST');
    expect(radio('Grid')).toHaveAttribute('data-analytics-id', 'VIEW_GRID');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'hosts', view: 'list' });

    render(
      <SegmentedControl defaultValue='list'>
        <SegmentedControlItem
          value='list'
          data-testid='item-list'
          data-analytics-id='VIEW_LIST'
          data-analytics-props={payload}
        >
          List
        </SegmentedControlItem>
      </SegmentedControl>,
    );

    expect(radio('List')).toHaveAttribute('data-analytics-id', 'VIEW_LIST');
    expect(radio('List')).toHaveAttribute('data-analytics-props', payload);
  });

  it('lands data-analytics-id on the input, not on the label', () => {
    renderSegmentedControl();

    const radios = document.querySelectorAll('input[type="radio"]');
    expect(radios).toHaveLength(2);
    radios.forEach(input => {
      expect(input).toHaveAttribute('data-analytics-id');
    });
    expect(screen.getByTestId('item-list')).not.toHaveAttribute('data-analytics-id');
    expect(screen.getByTestId('item-grid')).not.toHaveAttribute('data-analytics-id');
  });

  it('preserves data-analytics-id across selection changes', async () => {
    renderSegmentedControl();

    await userEvent.click(screen.getByTestId('item-grid'));
    expect(radio('List')).toHaveAttribute('data-analytics-id', 'VIEW_LIST');
    expect(radio('Grid')).toHaveAttribute('data-analytics-id', 'VIEW_GRID');
    expect(checkedValues()).toEqual(['grid']);

    await userEvent.click(screen.getByTestId('item-list'));
    expect(radio('List')).toHaveAttribute('data-analytics-id', 'VIEW_LIST');
    expect(radio('Grid')).toHaveAttribute('data-analytics-id', 'VIEW_GRID');
    expect(checkedValues()).toEqual(['list']);
  });

  it('user clicks resolve each item to its own data-analytics-id via closest()', async () => {
    const captured = captureAnalyticsClicks();

    renderSegmentedControl();

    await userEvent.click(screen.getByTestId('item-grid'));
    await userEvent.click(screen.getByTestId('item-list'));

    expect(captured).toHaveBeenCalledWith('VIEW_GRID');
    expect(captured).toHaveBeenCalledWith('VIEW_LIST');
  });

  it('SegmentedControlButton carries its own data-analytics-id distinct from items', () => {
    render(
      <SegmentedControl defaultValue='list'>
        <SegmentedControlItem value='list' data-testid='item-list' data-analytics-id='VIEW_LIST'>
          List
        </SegmentedControlItem>
        <SegmentedControlButton data-testid='more' data-analytics-id='VIEW_MORE'>
          More
        </SegmentedControlButton>
      </SegmentedControl>,
    );

    expect(radio('List')).toHaveAttribute('data-analytics-id', 'VIEW_LIST');
    expect(screen.getByTestId('more')).toHaveAttribute('data-analytics-id', 'VIEW_MORE');
  });
});

describe('fullWidth', () => {
  const renderWithWidth = (fullWidth?: boolean) =>
    render(
      <SegmentedControl defaultValue='list' fullWidth={fullWidth} data-testid='seg'>
        <SegmentedControlItem value='list'>List</SegmentedControlItem>
      </SegmentedControl>,
    );

  it('hugs its content by default', () => {
    renderWithWidth();

    expect(screen.getByTestId('seg')).toHaveClass('w-fit');
    expect(screen.getByTestId('seg')).not.toHaveClass('w-full');
  });

  it('stretches only when fullWidth is true', () => {
    renderWithWidth(true);

    expect(screen.getByTestId('seg')).toHaveClass('w-full');
    expect(screen.getByTestId('seg')).not.toHaveClass('w-fit');
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Pins = [
      Equals<SegmentedControlProps['value'], string | null | undefined>,
      Equals<SegmentedControlProps['defaultValue'], string | null | undefined>,
      Equals<
        SegmentedControlProps['onValueChange'],
        ((value: string | null, details: SegmentedControlValueChangeDetails) => void) | undefined
      >,
      Equals<
        SegmentedControlValueChangeReason,
        'item-press' | 'list-navigation' | 'reset' | 'imperative'
      >,
      Equals<SegmentedControlValueChangeDetails['reason'], SegmentedControlValueChangeReason>,
      Equals<SegmentedControlProps['name'], string | undefined>,
      Equals<SegmentedControlProps['disabled'], boolean | undefined>,
      Equals<SegmentedControlProps['fullWidth'], boolean | undefined>,
      Equals<SegmentedControlProps['asChild'], boolean | undefined>,
      Equals<SegmentedControlProps['data-testid'], string | undefined>,
      Equals<'onChange' extends keyof SegmentedControlProps ? true : false, false>,
      Equals<'orientation' extends keyof SegmentedControlProps ? true : false, false>,
      Equals<SegmentedControlItemProps['value'], string>,
      Equals<SegmentedControlItemProps['disabled'], boolean | undefined>,
      Equals<SegmentedControlItemProps['data-testid'], string | undefined>,
      Equals<SegmentedControlItemProps['ref'], Ref<HTMLInputElement> | undefined>,
      Equals<'checked' extends keyof SegmentedControlItemProps ? true : false, false>,
      Equals<'name' extends keyof SegmentedControlItemProps ? true : false, false>,
      Equals<'asChild' extends keyof SegmentedControlItemProps ? true : false, false>,
      Equals<SegmentedControlButtonProps, Omit<ArkButtonProps, 'as'>>,
      Equals<SegmentedControlSeparatorProps, ArkSeparatorProps>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('segmented-control-api: the unkeyed details name is gone; form props are deferred (R214)', () => {
    // SegmentedControlChangeDetails → SegmentedControlValueChangeDetails: the index names every
    // export, and not this one.
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bSegmentedControlChangeDetails\b/,
    );
    // No DS oracle (components/SegmentedControl has none of them): absent in lab too.
    const deferred: [
      HasKey<SegmentedControlProps, 'readOnly'>,
      HasKey<SegmentedControlProps, 'invalid'>,
      HasKey<SegmentedControlProps, 'required'>,
      HasKey<SegmentedControlProps, 'form'>,
    ] = [false, false, false, false];
    expect(deferred).toEqual([false, false, false, false]);
  });
});

const Controlled = () => {
  const [value, setValue] = useState<string | null>('1');
  return (
    <SegmentedControl value={value} onValueChange={setValue}>
      <SegmentedControlItem value='1'>
        Headers
        <NumericBadge>33</NumericBadge>
      </SegmentedControlItem>
      <SegmentedControlItem value='2'>
        Parameters
        <NumericBadge>100</NumericBadge>
      </SegmentedControlItem>
      <SegmentedControlItem value='3'>Schema</SegmentedControlItem>
    </SegmentedControl>
  );
};

const MANY_ITEMS = Array.from({ length: 10 }, (_, index) => ({
  id: String(index + 1),
  text: `Item ${index + 1}`,
}));

const Many = () => {
  const [value, setValue] = useState<string | null>('1');
  return (
    <div className='w-480'>
      <SegmentedControl
        data-testid='segmented-control'
        className='w-full'
        value={value}
        onValueChange={setValue}
      >
        <OverflowList
          items={MANY_ITEMS}
          itemRenderer={item => (
            <SegmentedControlItem key={item.id} value={item.id}>
              {item.text}
            </SegmentedControlItem>
          )}
          overflowRenderer={hidden => (
            <DropdownMenu>
              <SegmentedControlSeparator />
              <DropdownMenuTrigger asChild>
                <SegmentedControlButton
                  className={cn(
                    hidden.some(item => item.id === value) &&
                      'bg-bg-surface-3 text-text-primary shadow-sm',
                  )}
                >
                  <Ellipsis />
                  More
                </SegmentedControlButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup value={value ?? undefined} onValueChange={setValue}>
                  {hidden.map(item => (
                    <DropdownMenuRadioItem key={item.id} value={item.id}>
                      {item.text}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
      </SegmentedControl>
    </div>
  );
};

// Every components/SegmentedControl story through the lab API, in the same state.
const labStories: Record<string, ReactElement> = {
  Basic: (
    <SegmentedControl defaultValue='1' data-testid='segmented-control'>
      <SegmentedControlItem value='1'>
        Headers
        <NumericBadge>33</NumericBadge>
      </SegmentedControlItem>
      <SegmentedControlItem value='2'>
        Parameters
        <NumericBadge>100</NumericBadge>
      </SegmentedControlItem>
      <SegmentedControlItem value='3'>Schema</SegmentedControlItem>
    </SegmentedControl>
  ),
  Disabled: (
    <SegmentedControl defaultValue='1'>
      <SegmentedControlItem value='1'>Active</SegmentedControlItem>
      <SegmentedControlItem value='2' disabled>
        Disabled
      </SegmentedControlItem>
      <SegmentedControlItem value='3'>Normal</SegmentedControlItem>
    </SegmentedControl>
  ),
  Icons: (
    <SegmentedControl defaultValue='1'>
      <SegmentedControlItem value='1'>
        <ChevronLeft />
        Previous
      </SegmentedControlItem>
      <SegmentedControlItem value='2'>
        <Search />
        Search
      </SegmentedControlItem>
      <SegmentedControlItem value='3'>
        Next
        <ChevronRight />
      </SegmentedControlItem>
    </SegmentedControl>
  ),
  IconOnly: (
    <SegmentedControl defaultValue='user'>
      <SegmentedControlItem value='user' aria-label='User'>
        <Home />
        <NumericBadge>1</NumericBadge>
      </SegmentedControlItem>
      <SegmentedControlItem value='settings' aria-label='Settings'>
        <SlidersHorizontal />
      </SegmentedControlItem>
      <SegmentedControlItem value='search' aria-label='Search'>
        <Search />
      </SegmentedControlItem>
    </SegmentedControl>
  ),
  MoreButton: (
    <SegmentedControl defaultValue='1'>
      <SegmentedControlItem value='1'>
        Headers
        <NumericBadge>33</NumericBadge>
      </SegmentedControlItem>
      <SegmentedControlItem value='2'>
        Parameters
        <NumericBadge>100</NumericBadge>
      </SegmentedControlItem>
      <SegmentedControlItem value='3'>Schema</SegmentedControlItem>
      <SegmentedControlSeparator />
      <SegmentedControlButton>
        <Ellipsis />
        More
      </SegmentedControlButton>
    </SegmentedControl>
  ),
  Many: <Many />,
  Badge: (
    <SegmentedControl defaultValue='icon-badge'>
      <SegmentedControlItem value='icon-only' aria-label='Icon'>
        <CircleDashed />
      </SegmentedControlItem>
      <SegmentedControlItem value='icon-badge' aria-label='Icon with badge'>
        <CircleDashed />
        <NumericBadge>1</NumericBadge>
      </SegmentedControlItem>
      <SegmentedControlItem value='text-badge'>
        Items
        <NumericBadge>99</NumericBadge>
      </SegmentedControlItem>
    </SegmentedControl>
  ),
  FullWidth: (
    <div className='min-w-800'>
      <SegmentedControl defaultValue='1' fullWidth>
        <SegmentedControlItem value='1'>
          Overview
          <NumericBadge>12</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='2'>Analytics</SegmentedControlItem>
        <SegmentedControlItem value='3'>
          Reports
          <NumericBadge>5</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='4'>Settings</SegmentedControlItem>
      </SegmentedControl>
    </div>
  ),
  Controlled: <Controlled />,
  FormField: (
    <Field>
      <FieldLabel>
        Label
        <Tooltip>
          <TooltipTrigger>
            <Info />
          </TooltipTrigger>
          <TooltipContent>Additional information</TooltipContent>
        </Tooltip>
      </FieldLabel>
      <FieldDescription>This is an input description.</FieldDescription>
      <SegmentedControl defaultValue='1'>
        <SegmentedControlItem value='1'>
          Headers
          <NumericBadge>33</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='2'>
          Parameters
          <NumericBadge>100</NumericBadge>
        </SegmentedControlItem>
        <SegmentedControlItem value='3'>Schema</SegmentedControlItem>
      </SegmentedControl>
    </Field>
  ),
};

const arkStories = Object.keys(ArkStories)
  .filter(name => name !== 'default')
  .map(name => [name, storyComponent(ArkStories, name)] as const);

// Ark's parts are `data-scope="segment-group"`, the kernel's slots `radio-group*`. The input is
// the radio in both; Ark's carries no data-scope/data-part, the lab's a data-slot. Both focus the
// label (`tabindex=0`) and, after Space, Enter or a click, the input inside it. Ark's
// `focus-visible:` ring is on the focused label only, so it vanishes on the input; the lab's ring
// stays while either shows focus.
const RING = '[&:focus-visible,&:has(:focus-visible)]:';
const PARITY = {
  ignoreSlots: ['radio-group-item-input'],
  aliases: {
    'segment-group': 'radio-group',
    'segment-group-item': 'radio-group-item',
    'segment-group-item-control': 'radio-group-item-control',
    'segment-group-indicator': 'radio-group-indicator',
  },
  // Ark positions the pill with an inline `position: relative` on the group.
  labOnlyClasses: { 'radio-group': 'relative' },
  classAliases: {
    'focus-visible:outline-none': `${RING}outline-none`,
    'focus-visible:ring-3': `${RING}ring-3`,
    'focus-visible:ring-focus-primary': `${RING}ring-focus-primary`,
  },
};

// Many's More button is a slotted menu trigger, which keeps the plain `focus-visible:` ring the
// item aliases above would rewrite; the unslotted check below compares its classes as they are.
const parityOf = (name: string) =>
  name === 'Many' ? { ...PARITY, ignoreSlots: [...PARITY.ignoreSlots, 'menu-trigger'] } : PARITY;

// lookParity sees slotted elements only; icons, the separator and the More button have no
// data-slot, so every element inside the group (the inputs aside) is compared here too, in order.
const inner = (tree: ReactElement) => {
  const { container, unmount } = render(tree);
  const group = container.querySelector('[role="radiogroup"]');
  const looks = [...(group?.querySelectorAll('*') ?? [])]
    .filter(el => el.tagName !== 'INPUT' && el.tagName !== 'LABEL')
    .map(el => `${el.tagName} ${[...el.classList].sort().join(' ')}`);
  unmount();
  return looks;
};

describe('Look parity with components/SegmentedControl', () => {
  it('has a lab case for every Ark story', () => {
    expect(Object.keys(labStories).sort()).toEqual(arkStories.map(([name]) => name).sort());
  });

  for (const [name, ArkStory] of arkStories) {
    it(`${name}: every slot has the classes and state attributes of the Ark story`, async () => {
      expect(await lookParity(defined(labStories[name], name), <ArkStory />, parityOf(name))).toBe(
        '',
      );
    });
    it(`${name}: unslotted elements inside the group have the Ark classes`, () => {
      const lab = inner(defined(labStories[name], name));
      expect(lab.length).toBeGreaterThan(0);
      expect(lab).toEqual(inner(<ArkStory />));
    });
  }

  // Not in Ark's props type: it reaches Ark's root through the div props.
  const ARK_DISABLED: object = { disabled: true };
  it('a disabled group matches Ark slot by slot', async () => {
    const lab = (
      <SegmentedControl disabled defaultValue='a'>
        <SegmentedControlItem value='a'>a</SegmentedControlItem>
        <SegmentedControlItem value='b'>b</SegmentedControlItem>
      </SegmentedControl>
    );
    const ark = (
      // `disabled` reaches Ark's root through the div props.
      <ArkSegmentedControl {...ARK_DISABLED} defaultValue='a'>
        <ArkSegmentedControlItem value='a'>a</ArkSegmentedControlItem>
        <ArkSegmentedControlItem value='b'>b</ArkSegmentedControlItem>
      </ArkSegmentedControl>
    );
    expect(await lookParity(lab, ark, PARITY)).toBe('');
  });

  it('the pill (hidden until measured, so skipped above) has the Ark indicator classes', () => {
    render(defined(labStories.Basic));
    const pill = screen.getByTestId('segmented-control').firstElementChild;
    expect(pill?.tagName).toBe('DIV');
    expect(pill).toHaveAttribute('hidden');
    expect([...(pill?.classList ?? [])].sort()).toEqual(
      segmentedControlIndicatorClassNames.split(' ').sort(),
    );
  });

  it('the pill takes the checked item rect and follows the selection', async () => {
    render(
      <SegmentedControl defaultValue='a' data-testid='seg'>
        {['a', 'b', 'c'].map(value => (
          <SegmentedControlItem key={value} value={value} data-testid={`item-${value}`}>
            {value}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>,
    );
    const rects: Record<string, [number, number]> = { a: [4, 40], b: [44, 50], c: [94, 30] };
    for (const [key, [left, width]] of Object.entries(rects)) {
      const item = screen.getByTestId(`item-${key}`);
      Object.defineProperty(item, 'offsetLeft', { value: left });
      Object.defineProperty(item, 'offsetWidth', { value: width });
      Object.defineProperty(item, 'offsetHeight', { value: 28 });
    }
    await userEvent.click(screen.getByTestId('item-b'));
    const pill = ofType(screen.getByTestId('seg').firstElementChild, HTMLElement);
    expect(pill).not.toHaveAttribute('hidden');
    expect(pill.style.getPropertyValue('--left')).toBe('44px');
    expect(pill.style.getPropertyValue('--width')).toBe('50px');
    expect(pill.style.getPropertyValue('--height')).toBe('28px');
    await userEvent.keyboard('{ArrowRight}');
    expect(pill.style.getPropertyValue('--left')).toBe('94px');
  });
});

// The stories without a focusable element inside the group.
const patternCases = Object.fromEntries(
  Object.entries(labStories).filter(([name]) => name !== 'MoreButton' && name !== 'Many'),
);

// Ark's SegmentGroup keyboard model, which the lab matches, is not the APG's: every segment is a
// tab stop, and arrows work only once Space, Enter or a click has focused the radio inside.
const SEGMENT_MODEL = ['tab stops (', 'takes Tab, but the checked radio', 'outside the radios'];
const kinds = (problems: string[]) =>
  [...new Set(problems.flatMap(problem => SEGMENT_MODEL.filter(kind => problem.includes(kind))))]
    .sort()
    .join('\n');

describe('Behavior', () => {
  for (const [name, story] of Object.entries(patternCases)) {
    it(`${name}: passes checkPattern radio-group, but for Ark's segment keyboard model`, async () => {
      const { container } = render(story);
      const group = query(container, '[role="radiogroup"]', Element);
      // The stories don't name their groups: name it here.
      group.setAttribute('aria-label', 'View');
      await checkPattern(group, 'radio-group', { act, exempt: SEGMENT_MODEL });
    });
  }

  it('departs from the APG pattern exactly as Ark does', async () => {
    const problems = async (tree: ReactElement) => {
      const { container, unmount } = render(tree);
      const group = query(container, '[role="radiogroup"]', Element);
      group.setAttribute('aria-label', 'View');
      const found = await patternProblems(group, 'radio-group', { act });
      unmount();
      return kinds(found);
    };
    const lab = await problems(defined(labStories.Basic));
    expect(lab.split('\n')).toHaveLength(SEGMENT_MODEL.length);
    const ArkBasic = storyComponent(ArkStories, 'Basic');
    expect(lab).toBe(await problems(<ArkBasic />));
  });

  it('the More button is one more tab stop inside the radiogroup (same in Ark)', async () => {
    const { container } = render(defined(labStories.MoreButton));
    const group = query(container, '[role="radiogroup"]', Element);
    const tabStops = [...group.querySelectorAll<HTMLElement>('label, input, button')].filter(
      el => el.tabIndex >= 0,
    );
    expect(tabStops.map(el => el.tagName)).toEqual(['LABEL', 'LABEL', 'LABEL', 'BUTTON']);
  });

  it('every enabled segment is a tab stop (Ark); arrows on a segment do nothing', async () => {
    const onValueChange = rs.fn();
    render(
      <SegmentedControl defaultValue='1' onValueChange={onValueChange}>
        <SegmentedControlItem value='1'>Active</SegmentedControlItem>
        <SegmentedControlItem value='2' disabled>
          Disabled
        </SegmentedControlItem>
        <SegmentedControlItem value='3'>Normal</SegmentedControlItem>
      </SegmentedControl>,
    );
    const segment = (name: string) => ofType(screen.getByText(name).closest('label'), HTMLElement);
    for (const name of ['Active', 'Disabled', 'Normal']) {
      expect(radio(name)).toHaveAttribute('tabindex', '-1');
    }
    await userEvent.tab();
    expect(segment('Active')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(segment('Active')).toHaveFocus();
    await userEvent.tab();
    expect(segment('Normal')).toHaveFocus();
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('Space or Enter on a segment checks it and focuses its radio, where arrows check the next enabled one and wrap (Ark)', async () => {
    const onValueChange = rs.fn();
    render(
      <SegmentedControl defaultValue='1' onValueChange={onValueChange}>
        <SegmentedControlItem value='1'>Active</SegmentedControlItem>
        <SegmentedControlItem value='2' disabled>
          Disabled
        </SegmentedControlItem>
        <SegmentedControlItem value='3'>Normal</SegmentedControlItem>
      </SegmentedControl>,
    );
    const segment = (name: string) => ofType(screen.getByText(name).closest('label'), HTMLElement);
    act(() => segment('Normal').focus());
    await userEvent.keyboard(' ');
    expect(radio('Normal')).toHaveFocus();
    expect(checkedValues()).toEqual(['3']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      '3',
      expect.objectContaining({ reason: 'item-press' }),
    );
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('Active')).toHaveFocus();
    expect(checkedValues()).toEqual(['1']);
    expect(onValueChange).toHaveBeenLastCalledWith(
      '1',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await userEvent.keyboard('{ArrowUp}');
    expect(radio('Normal')).toHaveFocus();
    act(() => segment('Active').focus());
    await userEvent.keyboard('{Enter}');
    expect(radio('Active')).toHaveFocus();
    expect(checkedValues()).toEqual(['1']);
    // Shift+Tab from the radio goes to its own segment, Tab to the next one.
    await userEvent.tab({ shift: true });
    expect(segment('Active')).toHaveFocus();
  });

  it('value null: nothing checked, every enabled segment still takes Tab', async () => {
    render(
      <SegmentedControl value={null}>
        <SegmentedControlItem value='a' disabled>
          A
        </SegmentedControlItem>
        <SegmentedControlItem value='b'>B</SegmentedControlItem>
        <SegmentedControlItem value='c'>C</SegmentedControlItem>
      </SegmentedControl>,
    );
    expect(checkedValues()).toEqual([]);
    await userEvent.tab();
    expect(screen.getByText('B').closest('label')).toHaveFocus();
  });

  it('a value naming no item checks none and is not rewritten', async () => {
    const onValueChange = rs.fn();
    render(
      <SegmentedControl value='gone' onValueChange={onValueChange}>
        <SegmentedControlItem value='a'>A</SegmentedControlItem>
        <SegmentedControlItem value='b'>B</SegmentedControlItem>
      </SegmentedControl>,
    );
    expect(checkedValues()).toEqual([]);
    await userEvent.tab();
    expect(screen.getByText('A').closest('label')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('Space on the focused segment and a click report item-press', async () => {
    const onValueChange = rs.fn();
    render(
      <SegmentedControl value={null} onValueChange={onValueChange}>
        <SegmentedControlItem value='a'>A</SegmentedControlItem>
        <SegmentedControlItem value='b'>B</SegmentedControlItem>
      </SegmentedControl>,
    );
    await userEvent.tab();
    await userEvent.keyboard(' ');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'a',
      expect.objectContaining({ reason: 'item-press' }),
    );
    await userEvent.click(screen.getByText('B'));
    expect(onValueChange).toHaveBeenLastCalledWith(
      'b',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('onValueChange(value, details): a controlled value stays when ignored; cancel() vetoes', async () => {
    const onValueChange = rs.fn();
    const { unmount } = render(
      <SegmentedControl value='x' onValueChange={onValueChange}>
        <SegmentedControlItem value='x'>x</SegmentedControlItem>
        <SegmentedControlItem value='y'>y</SegmentedControlItem>
      </SegmentedControl>,
    );
    await userEvent.click(radio('y'));
    expect(onValueChange).toHaveBeenCalledWith(
      'y',
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(checkedValues()).toEqual(['x']);
    unmount();
    render(
      <SegmentedControl defaultValue='x' onValueChange={(_value, details) => details.cancel()}>
        <SegmentedControlItem value='x'>x</SegmentedControlItem>
        <SegmentedControlItem value='y'>y</SegmentedControlItem>
      </SegmentedControl>,
    );
    await userEvent.click(radio('y'));
    expect(checkedValues()).toEqual(['x']);
  });

  it('a controlled control follows onValueChange={setValue} (the Controlled story)', async () => {
    render(defined(labStories.Controlled));
    expect(checkedValues()).toEqual(['1']);
    await userEvent.click(screen.getByText('Schema'));
    expect(checkedValues()).toEqual(['3']);
    expect(screen.getByText('Schema').closest('label')).toHaveAttribute('data-state', 'checked');
  });

  it('disabled on the root disables every item: no tab stop, no change', async () => {
    const onValueChange = rs.fn();
    render(
      <SegmentedControl disabled defaultValue='a' onValueChange={onValueChange}>
        <SegmentedControlItem value='a'>A</SegmentedControlItem>
        <SegmentedControlItem value='b'>B</SegmentedControlItem>
      </SegmentedControl>,
    );
    expect(radio('A')).toBeDisabled();
    expect(radio('B')).toBeDisabled();
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    await userEvent.click(screen.getByText('B'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(checkedValues()).toEqual(['a']);
  });

  it('in a form: submits name=value only for the checked item; form.reset() restores the default (Review Focus 5)', async () => {
    render(
      <form data-testid='form'>
        <SegmentedControl name='view' defaultValue='list'>
          <SegmentedControlItem value='list'>List</SegmentedControlItem>
          <SegmentedControlItem value='grid'>Grid</SegmentedControlItem>
        </SegmentedControl>
        <SegmentedControl name='size' defaultValue={null}>
          <SegmentedControlItem value='s'>S</SegmentedControlItem>
          <SegmentedControlItem value='m'>M</SegmentedControlItem>
        </SegmentedControl>
      </form>,
    );
    const form = byTestId('form', HTMLFormElement);
    const data = () =>
      [...new FormData(form)].map(
        ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`,
      );
    expect(data()).toEqual(['view=list']);
    await userEvent.click(screen.getByText('Grid'));
    await userEvent.click(screen.getByText('M'));
    expect(data()).toEqual(['view=grid', 'size=m']);
    act(() => form.reset());
    await waitFor(() => expect(data()).toEqual(['view=list']));
  });
});

describe('Test ids, refs and props', () => {
  it('cascades test ids: --item, --input, --button, --separator', () => {
    render(
      <SegmentedControl defaultValue='a' data-testid='seg'>
        <SegmentedControlItem value='a'>A</SegmentedControlItem>
        <SegmentedControlItem value='b' data-testid='b'>
          B
        </SegmentedControlItem>
        <SegmentedControlSeparator />
        <SegmentedControlButton>More</SegmentedControlButton>
      </SegmentedControl>,
    );
    expect(screen.getByTestId('seg')).toHaveAttribute('role', 'radiogroup');
    expect(screen.getByTestId('seg--item').tagName).toBe('LABEL');
    expect(screen.getByTestId('seg--item--input')).toBe(radio('A'));
    expect(screen.getByTestId('b').tagName).toBe('LABEL');
    expect(screen.getByTestId('b--input')).toBe(radio('B'));
    expect(screen.getByTestId('seg--separator')).toBeInTheDocument();
    expect(screen.getByTestId('seg--button')).toHaveTextContent('More');
  });

  it('renders no derived test id without a root one', () => {
    const { container } = render(defined(labStories.MoreButton));
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('ref lands on the input; className and style on the label; ref, className and div props on the root', () => {
    const ref = createRef<HTMLInputElement>();
    const rootRef = createRef<HTMLDivElement>();
    render(
      <SegmentedControl ref={rootRef} aria-label='View' className='extra-root' defaultValue='a'>
        <SegmentedControlItem
          value='a'
          ref={ref}
          id='a'
          className='extra'
          style={{ order: 1 }}
          data-testid='a'
        >
          A
        </SegmentedControlItem>
      </SegmentedControl>,
    );
    expect(ref.current).toBe(radio('A'));
    expect(radio('A')).toHaveAttribute('id', 'a');
    expect(screen.getByTestId('a')).toHaveClass('extra');
    expect(screen.getByTestId('a')).toHaveStyle({ order: '1' });
    expect(rootRef.current).toBe(screen.getByRole('radiogroup', { name: 'View' }));
    expect(rootRef.current).toHaveClass('extra-root');
  });

  it('asChild on the root renders the child as the radiogroup', () => {
    render(
      <SegmentedControl asChild defaultValue='a' data-testid='seg'>
        <section>
          <SegmentedControlItem value='a'>A</SegmentedControlItem>
        </section>
      </SegmentedControl>,
    );
    expect(screen.getByTestId('seg').tagName).toBe('SECTION');
    expect(screen.getByTestId('seg')).toHaveAttribute('role', 'radiogroup');
  });

  it('carries no Ark markup (data-scope, data-part)', () => {
    for (const story of Object.values(labStories)) {
      const { container, unmount } = render(story);
      // FormField's Tooltip is Ark; the control itself has none.
      const group = query(container, '[role="radiogroup"]', Element);
      expect(group.matches('[data-scope], [data-part]')).toBe(false);
      expect(group.querySelectorAll('[data-scope], [data-part]')).toHaveLength(0);
      unmount();
    }
  });
});

// Ported from components/SegmentedControl/SegmentedControl.test.tsx: "inside an OverflowList".
describe('inside an OverflowList', () => {
  const ITEMS = ['list', 'grid', 'board'];

  it('renders no second radio for a value in the measurement layer', () => {
    render(
      <SegmentedControl defaultValue='list'>
        <OverflowList
          items={ITEMS}
          itemRenderer={item => (
            <SegmentedControlItem key={item} value={item}>
              {item}
            </SegmentedControlItem>
          )}
        />
      </SegmentedControl>,
    );

    const values = screen
      .queryAllByRole('radio', { hidden: true })
      .map(radio => radio.getAttribute('value'));
    expect(new Set(values).size).toBe(values.length);
    // The measured copies are still there, as plain text.
    expect(screen.getAllByText('list').length).toBeGreaterThan(values.includes('list') ? 1 : 0);
  });
});
