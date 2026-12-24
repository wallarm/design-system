// No DS ToggleGroup exists; the look comes from components/ToggleButton. Ported from
// components/ToggleButton/ToggleButton.test.tsx: all four scenarios, none dropped (none asserts Zag
// internals; ToggleButton has no Ark underneath). `onToggle(active, event)` becomes
// `onValueChange(value, details)` on the group. The interaction scenarios of ToggleButton.e2e.ts
// (toggles on click and back, takes focus) are ported as jsdom tests. Look parity: every
// ToggleButton story's state is rebuilt twice from one table, as lab ToggleGroups and as real
// ToggleButtons, and compared. ToggleButton renders no data-slot and no state attributes, so the
// reference side tags each button with the item's data-slot and copies the attributes the lab adds
// (aria-pressed, data-orientation, data-disabled) by hand. Only the classes are compared
// against ToggleButton; those attributes are restated, so their match proves nothing — the behavior
// tests below assert them against the pressed state. No ToggleButton class selects on them.

import type { CSSProperties, ReactElement, ReactNode, Ref } from 'react';
import { useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ChangeDetails } from '@wallarm-org/behaviors';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { ToggleButton } from '../../../components/ToggleButton';
import * as ToggleButtonStories from '../../../components/ToggleButton/ToggleButton.stories';
import { ChevronLeft, ChevronRight } from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { defined } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import {
  ToggleGroup,
  type ToggleGroupColor,
  ToggleGroupItem,
  type ToggleGroupItemProps,
  type ToggleGroupProps,
  type ToggleGroupSize,
  type ToggleGroupValueChangeDetails,
  type ToggleGroupValueChangeReason,
  type ToggleGroupVariant,
} from './index';

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the <button>', () => {
    render(
      <ToggleGroup aria-label='Editor'>
        <ToggleGroupItem value='wrap' data-analytics-id='TOGGLE_WRAP'>
          Wrap
        </ToggleGroupItem>
      </ToggleGroup>,
    );

    expect(screen.getByRole('button')).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'editor', flag: 'wrap' });

    render(
      <ToggleGroup aria-label='Editor'>
        <ToggleGroupItem
          value='wrap'
          data-analytics-id='TOGGLE_WRAP'
          data-analytics-props={payload}
        >
          Wrap
        </ToggleGroupItem>
      </ToggleGroup>,
    );

    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
    expect(btn).toHaveAttribute('data-analytics-props', payload);
  });

  it('onValueChange still fires when consumer attrs are present', async () => {
    const onValueChange = rs.fn();

    render(
      <ToggleGroup aria-label='Editor' onValueChange={onValueChange}>
        <ToggleGroupItem value='wrap' data-analytics-id='TOGGLE_WRAP'>
          Wrap
        </ToggleGroupItem>
      </ToggleGroup>,
    );

    await userEvent.click(screen.getByRole('button'));

    expect(onValueChange).toHaveBeenCalledWith(
      'wrap',
      expect.objectContaining({ reason: 'item-press', event: expect.anything() }),
    );
  });

  it('preserves data-analytics-id across toggle state changes', async () => {
    render(
      <ToggleGroup aria-label='Editor'>
        <ToggleGroupItem value='wrap' data-analytics-id='TOGGLE_WRAP'>
          Wrap
        </ToggleGroupItem>
      </ToggleGroup>,
    );

    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
  });

  it('user clicks resolve to the item via closest(), never to the group', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <ToggleGroup aria-label='Editor' data-testid='group'>
        <ToggleGroupItem value='wrap' data-analytics-id='TOGGLE_WRAP'>
          <ChevronLeft />
          Wrap
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(captured).toHaveBeenCalledWith('TOGGLE_WRAP');
    expect(screen.getByTestId('group')).not.toHaveAttribute('data-analytics-id');
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Single = Extract<ToggleGroupProps, { multiple?: false }>;
    type Multiple = Extract<ToggleGroupProps, { multiple: true }>;
    type Pins = [
      Equals<Single['value'], string | null | undefined>,
      Equals<Single['defaultValue'], string | null | undefined>,
      Equals<
        Single['onValueChange'],
        ((value: string | null, details: ToggleGroupValueChangeDetails) => void) | undefined
      >,
      Equals<Single['deselectable'], boolean | undefined>,
      Equals<Multiple['value'], string[] | undefined>,
      Equals<Multiple['defaultValue'], string[] | undefined>,
      Equals<
        Multiple['onValueChange'],
        ((value: string[], details: ToggleGroupValueChangeDetails) => void) | undefined
      >,
      Equals<Multiple['deselectable'], undefined>,
      Equals<ToggleGroupValueChangeDetails['reason'], 'item-press' | 'imperative'>,
      Equals<ToggleGroupProps['disabled'], boolean | undefined>,
      Equals<ToggleGroupProps['orientation'], 'horizontal' | 'vertical' | undefined>,
      Equals<ToggleGroupProps['loop'], boolean | undefined>,
      Equals<ToggleGroupProps['variant'], 'outline' | 'ghost' | undefined>,
      Equals<ToggleGroupProps['color'], 'brand' | 'neutral' | undefined>,
      Equals<ToggleGroupProps['size'], 'small' | 'medium' | 'large' | undefined>,
      Equals<ToggleGroupProps['asChild'], boolean | undefined>,
      Equals<ToggleGroupProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<ToggleGroupProps['className'], string | undefined>,
      Equals<ToggleGroupProps['style'], CSSProperties | undefined>,
      Equals<ToggleGroupProps['data-testid'], string | undefined>,
      Equals<'onChange' extends keyof ToggleGroupProps ? true : false, false>,
      Equals<ToggleGroupItemProps['value'], string>,
      Equals<ToggleGroupItemProps['disabled'], boolean | undefined>,
      Equals<ToggleGroupItemProps['loading'], boolean | undefined>,
      Equals<ToggleGroupItemProps['asChild'], boolean | undefined>,
      Equals<ToggleGroupItemProps['ref'], Ref<HTMLButtonElement> | undefined>,
      Equals<ToggleGroupItemProps['className'], string | undefined>,
      Equals<ToggleGroupItemProps['style'], CSSProperties | undefined>,
      Equals<ToggleGroupItemProps['children'], ReactNode>,
      Equals<ToggleGroupItemProps['data-testid'], string | undefined>,
      Equals<'active' | 'onToggle' extends keyof ToggleGroupItemProps ? true : false, false>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
  });
});

// One ToggleButton story's state: groups of buttons, each group sharing variant/color/size.
interface LookItem {
  label: ReactNode;
  pressed?: boolean;
  disabled?: boolean;
  loading?: boolean;
  'aria-label'?: string;
}
interface LookGroup {
  variant?: 'outline' | 'ghost';
  color?: 'brand' | 'neutral';
  size?: 'small' | 'medium' | 'large';
  items: LookItem[];
}

const icon = {
  left: (
    <>
      <ChevronLeft />
      Left icon
    </>
  ),
  right: (
    <>
      Right icon
      <ChevronRight />
    </>
  ),
  both: (
    <>
      <ChevronLeft />
      Both icons
      <ChevronRight />
    </>
  ),
};

// Each ToggleButton story (components/ToggleButton/ToggleButton.stories.tsx) at its default args.
const LOOKS: Record<string, LookGroup[]> = {
  Basic: [{ items: [{ label: 'Toggle Me' }] }],
  VariantsAndColors: [
    { variant: 'outline', color: 'brand', items: [{ label: 'Outline' }] },
    { variant: 'ghost', color: 'brand', items: [{ label: 'Ghost' }] },
    { variant: 'outline', color: 'neutral', items: [{ label: 'Outline' }] },
    { variant: 'ghost', color: 'neutral', items: [{ label: 'Ghost' }] },
  ],
  Sizes: [
    { size: 'small', items: [{ label: 'Small' }] },
    { size: 'medium', items: [{ label: 'Medium' }] },
    { size: 'large', items: [{ label: 'Large' }] },
  ],
  Disabled: [
    {
      items: [
        { label: 'Disabled', disabled: true },
        { label: 'Disabled Active', disabled: true, pressed: true },
      ],
    },
    { variant: 'ghost', items: [{ label: 'Ghost Disabled', disabled: true }] },
  ],
  Loading: [
    {
      items: [
        { label: 'Loading', loading: true },
        { label: 'Loading Active', loading: true, pressed: true },
      ],
    },
    { variant: 'ghost', items: [{ label: 'Ghost Loading', loading: true }] },
  ],
  Icons: [{ items: [{ label: icon.left }, { label: icon.right }, { label: icon.both }] }],
  IconOnly: [
    {
      items: [
        { label: <ChevronRight />, 'aria-label': 'Toggle option 1' },
        { label: <ChevronRight />, 'aria-label': 'Toggle option 2', loading: true },
        { label: <ChevronRight />, 'aria-label': 'Toggle option 3', disabled: true },
      ],
    },
  ],
  Controlled: [{ items: [{ label: 'Controlled', 'aria-label': 'Toggle option 1' }] }],
};
// Pressed in every variant and color, which no ToggleButton story shows enabled.
const PRESSED: LookGroup[] = (['brand', 'neutral'] as const).flatMap(color =>
  (['outline', 'ghost'] as const).map(variant => ({
    variant,
    color,
    items: [{ label: 'Off' }, { label: 'On', pressed: true }],
  })),
);

const labTree = (groups: LookGroup[]) => (
  <div>
    {groups.map(({ items, ...look }, g) => (
      <ToggleGroup
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed table
        key={g}
        aria-label={`Group ${g}`}
        multiple
        defaultValue={items.flatMap((item, i) => (item.pressed ? [String(i)] : []))}
        {...look}
      >
        {items.map(({ label, pressed: _pressed, ...item }, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed table
          <ToggleGroupItem key={i} value={String(i)} {...item}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    ))}
  </div>
);

const toggleButtonTree = (groups: LookGroup[]) => (
  <div>
    {groups.map(({ items, ...look }, g) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: a fixed table
      <div key={g}>
        {items.map(({ label, pressed = false, ...item }, i) => (
          <ToggleButton
            // biome-ignore lint/suspicious/noArrayIndexKey: a fixed table
            key={i}
            {...look}
            {...item}
            active={pressed}
            data-slot='toggle-group-item'
            aria-pressed={pressed}
            data-orientation='horizontal'
            data-disabled={item.disabled || item.loading ? '' : undefined}
          >
            {label}
          </ToggleButton>
        ))}
      </div>
    ))}
  </div>
);

// lookParity sees slotted elements only; an item's icons and loader spans have no data-slot.
const inner = (tree: ReactElement) => {
  const { container, unmount } = render(tree);
  const looks = [...container.querySelectorAll('[data-slot="toggle-group-item"]')].map(button =>
    [...button.querySelectorAll('*')]
      .map(el => `${el.tagName} ${[...el.classList].sort().join(' ')}`)
      .join(' | '),
  );
  unmount();
  return looks;
};

// The group has no ToggleButton counterpart; its items are what is compared.
const IGNORE = { ignoreSlots: ['toggle-group'] };

describe('Look parity with components/ToggleButton', () => {
  it('has a look case for every ToggleButton story', () => {
    const stories = Object.keys(ToggleButtonStories).filter(name => name !== 'default');
    expect(Object.keys(LOOKS).sort()).toEqual(stories.sort());
  });

  for (const [name, groups] of [...Object.entries(LOOKS), ['Pressed', PRESSED] as const]) {
    it(`${name}: every item has the classes and state attributes of the ToggleButton`, async () => {
      expect(await lookParity(labTree(groups), toggleButtonTree(groups), IGNORE)).toBe('');
    });
    it(`${name}: every element inside each item has the ToggleButton classes`, () => {
      const lab = inner(labTree(groups));
      expect(lab.length).toBeGreaterThan(0);
      expect(lab).toEqual(inner(toggleButtonTree(groups)));
    });
  }

  it('a pressed item draws differently from an unpressed one (the comparison sees state)', async () => {
    const off = [{ items: [{ label: 'X' }] }];
    const on = [{ items: [{ label: 'X', pressed: true }] }];
    expect(await lookParity(labTree(off), toggleButtonTree(on), IGNORE)).toMatch(/class=/);
  });
});

const button = (name: string) => screen.getByRole('button', { name });
const pressed = () =>
  screen
    .getAllByRole('button')
    .filter(el => el.getAttribute('aria-pressed') === 'true')
    .map(el => el.textContent);

describe('Behavior', () => {
  for (const [name, groups] of [...Object.entries(LOOKS), ['Pressed', PRESSED] as const]) {
    it(`${name}: every group passes checkPattern toggle-group`, async () => {
      render(labTree(groups));
      for (const group of screen.getAllByRole('group')) {
        await checkPattern(group, 'toggle-group', { act });
      }
    });
  }

  it('toggles active when clicked, and back when clicked again (ToggleButton.e2e)', async () => {
    render(
      <ToggleGroup aria-label='Editor'>
        <ToggleGroupItem value='wrap' data-testid='toggle-button'>
          Toggle Me
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    const item = screen.getByTestId('toggle-button');
    expect(item).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(item);
    expect(item).toHaveAttribute('aria-pressed', 'true');
    expect(item).toHaveAttribute('data-pressed', '');
    expect(item).not.toHaveAttribute('data-state');
    expect(item.className).toContain('overlay-states-brand-active');
    await userEvent.click(item);
    expect(item).toHaveAttribute('aria-pressed', 'false');
    expect(item.className).not.toContain('overlay-states-brand-active');
  });

  it('takes focus by Tab and shows the focus-visible ring classes (ToggleButton.e2e)', async () => {
    render(
      <ToggleGroup aria-label='Editor'>
        <ToggleGroupItem value='wrap' data-testid='toggle-button'>
          Toggle Me
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    await userEvent.tab();
    const item = screen.getByTestId('toggle-button');
    expect(item).toHaveFocus();
    expect(item.className).toContain('focus-visible:ring-3');
  });

  it('single: one pressed item, pressing it again clears it; onValueChange={setState} works', async () => {
    function Controlled() {
      const [value, setValue] = useState<string | null>('left');
      return (
        <ToggleGroup aria-label='Alignment' value={value} onValueChange={setValue}>
          <ToggleGroupItem value='left'>Left</ToggleGroupItem>
          <ToggleGroupItem value='right'>Right</ToggleGroupItem>
        </ToggleGroup>
      );
    }
    render(<Controlled />);
    expect(pressed()).toEqual(['Left']);
    await userEvent.click(button('Right'));
    expect(pressed()).toEqual(['Right']);
    await userEvent.click(button('Right'));
    expect(pressed()).toEqual([]);
  });

  it('deselectable false keeps the pressed item', async () => {
    render(
      <ToggleGroup aria-label='View' defaultValue='list' deselectable={false}>
        <ToggleGroupItem value='list'>List</ToggleGroupItem>
        <ToggleGroupItem value='grid'>Grid</ToggleGroupItem>
      </ToggleGroup>,
    );
    await userEvent.click(button('List'));
    expect(pressed()).toEqual(['List']);
  });

  it('multiple: onValueChange(string[], details); cancel() vetoes', async () => {
    const onValueChange = rs.fn((value: string[], details: ToggleGroupValueChangeDetails) => {
      if (value.includes('italic')) details.cancel();
    });
    render(
      <ToggleGroup aria-label='Text style' multiple onValueChange={onValueChange}>
        <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
        <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
      </ToggleGroup>,
    );
    await userEvent.click(button('Bold'));
    expect(onValueChange).toHaveBeenLastCalledWith(['bold'], expect.anything());
    await userEvent.click(button('Italic'));
    expect(pressed()).toEqual(['Bold']);
  });

  it('one tab stop, arrows move focus without pressing', async () => {
    render(
      <ToggleGroup aria-label='Alignment' defaultValue='center'>
        <ToggleGroupItem value='left'>Left</ToggleGroupItem>
        <ToggleGroupItem value='center'>Center</ToggleGroupItem>
        <ToggleGroupItem value='right'>Right</ToggleGroupItem>
      </ToggleGroup>,
    );
    await userEvent.tab();
    expect(button('Center')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Right')).toHaveFocus();
    expect(pressed()).toEqual(['Center']);
    await userEvent.keyboard(' ');
    expect(pressed()).toEqual(['Right']);
  });

  it('every item disabled (or the group): no tab stop, nothing presses, no error', async () => {
    const onValueChange = rs.fn();
    render(
      <>
        <ToggleGroup aria-label='A' onValueChange={onValueChange}>
          <ToggleGroupItem value='a' disabled>
            A
          </ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup aria-label='B' disabled onValueChange={onValueChange}>
          <ToggleGroupItem value='b'>B</ToggleGroupItem>
        </ToggleGroup>
        <button type='button'>After</button>
      </>,
    );
    await userEvent.tab();
    expect(button('After')).toHaveFocus();
    await userEvent.click(button('A'));
    await userEvent.click(button('B'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(button('B')).toBeDisabled();
    expect(button('B').className).toContain('disabled:opacity-50');
  });

  it('loading disables the item and keeps the label footprint behind the loader', async () => {
    const onValueChange = rs.fn();
    render(
      <ToggleGroup aria-label='Editor' onValueChange={onValueChange}>
        <ToggleGroupItem value='wrap' loading>
          Wrap
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    const item = screen.getByRole('button');
    expect(item).toBeDisabled();
    expect(item).toHaveAttribute('data-loading', 'true');
    await userEvent.click(item);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('vertical orientation marks the group and moves on Up/Down', async () => {
    render(
      <ToggleGroup aria-label='Panels' orientation='vertical' data-testid='group'>
        <ToggleGroupItem value='a'>A</ToggleGroupItem>
        <ToggleGroupItem value='b'>B</ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByTestId('group')).toHaveAttribute('data-orientation', 'vertical');
    expect(screen.getByTestId('group').className).toContain('flex-col');
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(button('B')).toHaveFocus();
  });
});

describe('Test ids, refs and props', () => {
  it('cascades test ids: group, group--item; an own test id wins', () => {
    render(
      <ToggleGroup aria-label='Editor' data-testid='group'>
        <ToggleGroupItem value='a'>A</ToggleGroupItem>
        <ToggleGroupItem value='b' data-testid='mine'>
          B
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(screen.getByTestId('group')).toBe(screen.getByRole('group'));
    expect(screen.getByTestId('group--item')).toBe(button('A'));
    expect(screen.getByTestId('mine')).toBe(button('B'));
  });

  it('renders no derived test id when the group has none', () => {
    const { container } = render(
      <ToggleGroup aria-label='Editor'>
        <ToggleGroupItem value='a'>A</ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('ref lands on the group div and on the item button; className and style pass through', () => {
    const groupRef = rs.fn();
    const itemRef = rs.fn();
    render(
      <ToggleGroup aria-label='Editor' ref={groupRef} className='mine' style={{ margin: 1 }}>
        <ToggleGroupItem value='a' ref={itemRef} className='own' style={{ padding: 2 }}>
          A
        </ToggleGroupItem>
      </ToggleGroup>,
    );
    expect(groupRef).toHaveBeenCalledWith(screen.getByRole('group'));
    expect(itemRef).toHaveBeenCalledWith(button('A'));
    expect(screen.getByRole('group')).toHaveClass('mine');
    expect(screen.getByRole('group')).toHaveStyle({ margin: '1px' });
    expect(button('A')).toHaveClass('own');
    expect(button('A')).toHaveStyle({ padding: '2px' });
  });

  it('asChild on the group and on an item', async () => {
    render(
      <ToggleGroup aria-label='Editor' asChild>
        <section>
          <ToggleGroupItem value='a' asChild>
            <a href='#a'>A</a>
          </ToggleGroupItem>
        </section>
      </ToggleGroup>,
    );
    expect(screen.getByRole('group').tagName).toBe('SECTION');
    const link = screen.getByText('A');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(link);
    expect(link).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders no data-part or data-scope', () => {
    const { container } = render(labTree(defined(LOOKS.Disabled, 'the Disabled look')));
    expect(container.querySelectorAll('[data-scope], [data-part]')).toHaveLength(0);
  });
});

describe('Keyed details names and look types', () => {
  it('pins the reason union, the details and the look types', () => {
    type Pins = [
      Equals<ToggleGroupValueChangeReason, 'item-press' | 'imperative'>,
      Equals<ToggleGroupValueChangeDetails, ChangeDetails<ToggleGroupValueChangeReason>>,
      Equals<ToggleGroupVariant, 'outline' | 'ghost'>,
      Equals<ToggleGroupColor, 'brand' | 'neutral'>,
      Equals<ToggleGroupSize, 'small' | 'medium' | 'large'>,
      Equals<ToggleGroupProps['variant'], ToggleGroupVariant | undefined>,
    ];
    const pins: Pins = [true, true, true, true, true, true];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('the unkeyed details name is gone', () => {
    // ToggleGroupChangeDetails → ToggleGroupValueChangeDetails: the index names every export.
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bToggleGroupChangeDetails\b/,
    );
  });
});
