// No DS Toolbar exists; items look like components/Button, separators like components/Separator.
// Ported from components/Button/Button.test.tsx: all six scenarios, none dropped (none asserts Zag
// internals; Button has no Ark underneath). `as='a'` becomes `asChild` around the `<a>`. The
// interaction scenarios of Button.e2e.ts (clickable when enabled, focus ring when focused) are
// ported as jsdom tests. Look parity: every Button story's state is rebuilt twice from one table, as
// ToolbarItems in a Toolbar and as real Buttons, and compared; separators against real
// `Separator decorative={false}`s. Button and Separator render no data-slot, so the reference side
// tags each element with the lab part's data-slot and restates the state attributes the lab adds
// (data-orientation, data-disabled) by hand. Only the classes are compared against Button; those
// attributes are restated, so their match proves nothing — the behavior tests below assert them.
// Separator renders its own aria-orientation and data-orientation, so those are compared for real.
import type { CSSProperties, ReactElement, ReactNode, Ref } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { checkPattern } from '@wallarm-org/behaviors/testing';
import { createPortal } from 'react-dom';

import { Button } from '../../../components/Button';
import * as ButtonStories from '../../../components/Button/Button.stories';
import { NumericBadge } from '../../../components/NumericBadge';
import { Separator } from '../../../components/Separator';
import { ChevronLeft, ChevronRight } from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { defined, ofType } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { RadioGroup, RadioGroupItem } from '../Radio';
import { SegmentedControl, SegmentedControlItem } from '../SegmentedControl';
import { ToggleButton } from '../ToggleButton';
import { ToggleGroup, ToggleGroupItem } from '../ToggleGroup';
import {
  Toolbar,
  ToolbarGroup,
  ToolbarInput,
  ToolbarItem,
  type ToolbarItemProps,
  type ToolbarProps,
  ToolbarSeparator,
  type ToolbarSeparatorProps,
} from './index';

describe('Attribute pass-through (Button.test)', () => {
  it('forwards arbitrary data-* to the click target', () => {
    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem data-analytics-id='TEST_ID'>Click</ToolbarItem>
      </Toolbar>,
    );

    expect(screen.getByRole('button')).toHaveAttribute('data-analytics-id', 'TEST_ID');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'host', mode: 'delete', count: 3 });

    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem data-analytics-id='HOST_DELETE_SUBMIT' data-analytics-props={payload}>
          Delete
        </ToolbarItem>
      </Toolbar>,
    );

    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('data-analytics-id', 'HOST_DELETE_SUBMIT');
    expect(btn).toHaveAttribute('data-analytics-props', payload);
  });

  it('does not let {...rest} fight type/disabled defaults', () => {
    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem disabled data-analytics-id='X'>
          Click
        </ToolbarItem>
        <ToolbarItem type='submit'>Submit</ToolbarItem>
      </Toolbar>,
    );

    const btn = screen.getByRole('button', { name: 'Click' });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('data-analytics-id', 'X');
    expect(btn).toHaveAttribute('type', 'button');
    expect(screen.getByRole('button', { name: 'Submit' })).toHaveAttribute('type', 'submit');
  });

  it('reaches the link target when the item is a link (was as="a")', () => {
    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem asChild data-analytics-id='LINK_NAV'>
          <a href='/docs'>Docs</a>
        </ToolbarItem>
      </Toolbar>,
    );

    expect(screen.getByRole('link')).toHaveAttribute('data-analytics-id', 'LINK_NAV');
    expect(screen.getByRole('link')).not.toHaveAttribute('type');
  });

  it('reaches the asChild target', () => {
    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem asChild>
          <a href='/docs' data-analytics-id='CHILD_NAV'>
            Docs
          </a>
        </ToolbarItem>
      </Toolbar>,
    );

    expect(screen.getByRole('link')).toHaveAttribute('data-analytics-id', 'CHILD_NAV');
  });

  it('user clicks resolve to the item via closest(), never to the toolbar', async () => {
    const captured = captureAnalyticsClicks();
    render(
      <Toolbar aria-label='Editor' data-testid='bar'>
        <ToolbarItem data-analytics-id='COPY'>
          <ChevronLeft />
          Copy
        </ToolbarItem>
      </Toolbar>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(captured).toHaveBeenCalledWith('COPY');
    expect(screen.getByTestId('bar')).not.toHaveAttribute('data-analytics-id');
  });
});

describe('Size variants (Button.test)', () => {
  it('renders the inline-edit (28px) height', () => {
    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem data-testid='button' size='inline-edit'>
          Save
        </ToolbarItem>
      </Toolbar>,
    );
    expect(screen.getByTestId('button').className).toContain('h-28');
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Pins = [
      Equals<ToolbarProps['orientation'], 'horizontal' | 'vertical' | undefined>,
      Equals<ToolbarProps['loop'], boolean | undefined>,
      Equals<ToolbarProps['disabled'], boolean | undefined>,
      Equals<ToolbarProps['asChild'], boolean | undefined>,
      Equals<ToolbarProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<ToolbarProps['className'], string | undefined>,
      Equals<ToolbarProps['style'], CSSProperties | undefined>,
      Equals<ToolbarProps['data-testid'], string | undefined>,
      Equals<
        ToolbarItemProps['variant'],
        'primary' | 'outline' | 'ghost' | 'secondary' | undefined
      >,
      Equals<
        ToolbarItemProps['color'],
        'brand' | 'neutral' | 'neutral-alt' | 'destructive' | undefined
      >,
      Equals<ToolbarItemProps['size'], 'small' | 'medium' | 'large' | 'inline-edit' | undefined>,
      Equals<ToolbarItemProps['fullWidth'], boolean | undefined>,
      Equals<ToolbarItemProps['loading'], boolean | undefined>,
      Equals<ToolbarItemProps['disabled'], boolean | undefined>,
      Equals<ToolbarItemProps['asChild'], boolean | undefined>,
      Equals<ToolbarItemProps['ref'], Ref<HTMLButtonElement> | undefined>,
      Equals<ToolbarItemProps['className'], string | undefined>,
      Equals<ToolbarItemProps['style'], CSSProperties | undefined>,
      Equals<ToolbarItemProps['children'], ReactNode>,
      Equals<ToolbarItemProps['data-testid'], string | undefined>,
      Equals<'as' | 'value' extends keyof ToolbarItemProps ? true : false, false>,
      Equals<ToolbarSeparatorProps['asChild'], boolean | undefined>,
      Equals<ToolbarSeparatorProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<ToolbarSeparatorProps['className'], string | undefined>,
      Equals<ToolbarSeparatorProps['data-testid'], string | undefined>,
      Equals<'orientation' extends keyof ToolbarSeparatorProps ? true : false, false>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
  });
});

// One Button story's state: the buttons it renders, at the story's default args.
interface LookItem {
  label: ReactNode;
  variant?: 'primary' | 'outline' | 'ghost' | 'secondary';
  color?: 'brand' | 'neutral' | 'neutral-alt' | 'destructive';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  link?: boolean;
}

const PAIRS = [
  { variant: 'primary', color: 'brand' },
  { variant: 'ghost', color: 'brand' },
  { variant: 'secondary', color: 'brand' },
  { variant: 'outline', color: 'neutral' },
  { variant: 'ghost', color: 'neutral' },
  { variant: 'secondary', color: 'neutral' },
  { variant: 'ghost', color: 'neutral-alt' },
  { variant: 'secondary', color: 'neutral-alt' },
  { variant: 'primary', color: 'destructive' },
  { variant: 'outline', color: 'destructive' },
  { variant: 'ghost', color: 'destructive' },
  { variant: 'secondary', color: 'destructive' },
] as const;

// Each Button story (components/Button/Button.stories.tsx) at its default args.
const LOOKS: Record<string, LookItem[]> = {
  Basic: [{ label: 'Button' }],
  Variants: PAIRS.map(pair => ({ ...pair, label: pair.variant })),
  Sizes: (['small', 'medium', 'large'] as const).map(size => ({ size, label: size })),
  Disabled: PAIRS.map(pair => ({ ...pair, label: pair.variant, disabled: true })),
  Loading: PAIRS.map(pair => ({ ...pair, label: pair.variant, loading: true })),
  Icons: [
    {
      label: (
        <>
          <ChevronLeft />
          Left icon
        </>
      ),
    },
    {
      label: (
        <>
          Right icon
          <ChevronRight />
        </>
      ),
    },
    {
      label: (
        <>
          <ChevronLeft />2 icons
          <ChevronRight />
        </>
      ),
    },
  ],
  Badge: [
    {
      label: (
        <>
          With badge
          <NumericBadge type='outline'>1</NumericBadge>
        </>
      ),
    },
  ],
  IconOnly: [
    { label: <ChevronRight /> },
    { label: <ChevronRight />, loading: true },
    { label: <ChevronRight />, disabled: true },
  ],
  LinkAsButton: [{ label: 'Button as link', link: true }],
  FullWidth: [{ label: 'Full width example', fullWidth: true }],
};

const linkOf = (label: ReactNode) => (
  <a href='https://google.com' target='_blank' rel='noopener noreferrer'>
    {label}
  </a>
);

const labTree = (items: LookItem[], orientation: 'horizontal' | 'vertical' = 'horizontal') => (
  <Toolbar aria-label='Look' orientation={orientation}>
    {items.map(({ label, link, ...item }, i) => (
      <ToolbarItem key={i} asChild={link} {...item}>
        {link ? linkOf(label) : label}
      </ToolbarItem>
    ))}
    <ToolbarSeparator />
  </Toolbar>
);

const buttonTree = (items: LookItem[], orientation: 'horizontal' | 'vertical' = 'horizontal') => (
  <div>
    {items.map(({ label, link, ...item }, i) => (
      <Button
        key={i}
        {...item}
        asChild={link}
        data-slot='toolbar-item'
        data-orientation={orientation}
        data-disabled={item.disabled || item.loading ? '' : undefined}
      >
        {link ? linkOf(label) : label}
      </Button>
    ))}
    <Separator
      data-slot='toolbar-separator'
      decorative={false}
      orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'}
    />
  </div>
);

// lookParity sees slotted elements only; an item's icons and loader spans have no data-slot.
const inner = (tree: ReactElement) => {
  const { container, unmount } = render(tree);
  // oxlint-disable-next-line wds/no-data-slot-locator -- every item of the lab and DS trees, which render no test ids; the slot is what both share
  const looks = [...container.querySelectorAll('[data-slot="toolbar-item"]')].map(el =>
    [...el.querySelectorAll('*')]
      .map(child => `${child.tagName} ${[...child.classList].sort().join(' ')}`)
      .join(' | '),
  );
  unmount();
  return looks;
};

// The toolbar root has no Button counterpart; its items and separator are what is compared.
const IGNORE = { ignoreSlots: ['toolbar'] };

describe('Look parity with components/Button and components/Separator', () => {
  it('has a look case for every Button story', () => {
    const stories = Object.keys(ButtonStories).filter(name => name !== 'default');
    expect(Object.keys(LOOKS).sort()).toEqual(stories.sort());
  });

  for (const [name, items] of Object.entries(LOOKS)) {
    it(`${name}: every item has the Button classes, the separator the Separator look`, async () => {
      expect(await lookParity(labTree(items), buttonTree(items), IGNORE)).toBe('');
    });
    it(`${name}: every element inside each item has the Button classes`, () => {
      const lab = inner(labTree(items));
      expect(lab.length).toBe(items.length);
      expect(lab).toEqual(inner(buttonTree(items)));
    });
  }

  it('a vertical toolbar: items and a horizontal separator match', async () => {
    const items = defined(LOOKS.Basic, 'the Basic look');
    expect(
      await lookParity(labTree(items, 'vertical'), buttonTree(items, 'vertical'), IGNORE),
    ).toBe('');
  });

  it('a different variant draws differently (the comparison sees the item look)', async () => {
    expect(
      await lookParity(
        labTree([{ label: 'X' }]),
        buttonTree([{ label: 'X', variant: 'ghost' }]),
        IGNORE,
      ),
    ).toMatch(/class=/);
  });

  it('a toggle group inside the toolbar draws its items exactly as outside one', async () => {
    const group = (
      <ToggleGroup aria-label='Style' multiple defaultValue={['b']} data-testid='style'>
        <ToggleGroupItem value='a'>A</ToggleGroupItem>
        <ToggleGroupItem value='b'>B</ToggleGroupItem>
      </ToggleGroup>
    );
    expect(
      await lookParity(<Toolbar aria-label='Editor'>{group}</Toolbar>, <div>{group}</div>, IGNORE),
    ).toBe('');
  });
});

const button = (name: string) => screen.getByRole('button', { name });
const stops = () =>
  [...screen.getByRole('toolbar').querySelectorAll<HTMLElement>('button, a')].filter(
    el => el.tabIndex === 0,
  );

function Editor(props: Omit<ToolbarProps, 'children'>) {
  return (
    <Toolbar aria-label='Editor' data-testid='bar' {...props}>
      <ToolbarItem variant='ghost' color='neutral'>
        Cut
      </ToolbarItem>
      <ToolbarSeparator />
      <ToggleGroup aria-label='Text style' multiple variant='ghost' data-testid='style'>
        <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
        <ToggleGroupItem value='italic' disabled>
          Italic
        </ToggleGroupItem>
        <ToggleGroupItem value='underline'>Underline</ToggleGroupItem>
      </ToggleGroup>
      <ToolbarSeparator />
      <ToolbarItem variant='ghost' color='neutral' asChild>
        <a href='#help'>Help</a>
      </ToolbarItem>
    </Toolbar>
  );
}

describe('Behavior', () => {
  for (const [name, items] of Object.entries(LOOKS)) {
    it(`${name}: the toolbar passes checkPattern toolbar`, async () => {
      render(labTree(items));
      await checkPattern(screen.getByRole('toolbar'), 'toolbar', { act });
    });
  }

  it('with a nested toggle group, vertical and disabled: passes checkPattern toolbar', async () => {
    for (const props of [
      {},
      { orientation: 'vertical' as const },
      { loop: false },
      { disabled: true },
    ]) {
      const { unmount } = render(<Editor {...props} />);
      await checkPattern(screen.getByRole('toolbar'), 'toolbar', { act });
      unmount();
    }
  });

  it('is clickable when enabled (Button.e2e)', async () => {
    const onClick = rs.fn();
    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem data-testid='button' onClick={onClick}>
          Button
        </ToolbarItem>
      </Toolbar>,
    );
    await userEvent.click(screen.getByTestId('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('takes focus by Tab and shows the focus-visible ring classes (Button.e2e)', async () => {
    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem data-testid='button'>Button</ToolbarItem>
      </Toolbar>,
    );
    await userEvent.tab();
    const item = screen.getByTestId('button');
    expect(item).toHaveFocus();
    expect(item.className).toContain('focus-visible:ring-3');
    expect(item.className).toContain('focus-visible:ring-focus-brand');
  });

  it('one tab stop across items and the nested toggle group; arrows skip separators and disabled items', async () => {
    render(
      <>
        <Editor />
        <button type='button'>After</button>
      </>,
    );
    expect(stops()).toEqual([button('Cut')]);
    expect(screen.getByTestId('style')).toHaveAttribute('role', 'group');
    await userEvent.tab();
    expect(button('Cut')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Bold')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Underline')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('link', { name: 'Help' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(button('Cut')).toHaveFocus();
    await userEvent.keyboard('{End}{ArrowLeft}');
    expect(button('Underline')).toHaveFocus();
    await userEvent.tab();
    expect(button('After')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(button('Underline')).toHaveFocus();
  });

  it('a toggle group portalled out of the toolbar keeps its own tab stop', async () => {
    render(
      <Toolbar aria-label='Format'>
        <ToolbarItem>Cut</ToolbarItem>
        {createPortal(
          <ToggleGroup aria-label='Style'>
            <ToggleGroupItem value='a'>A</ToggleGroupItem>
            <ToggleGroupItem value='b'>B</ToggleGroupItem>
          </ToggleGroup>,
          document.body,
        )}
      </Toolbar>,
    );
    expect(button('A')).toHaveAttribute('tabindex', '0');
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Cut')).toHaveFocus();
  });

  // UI SDK 2d80edd8: a segmented control joins the toolbar; a radio group (as UI SDK's Radio) doesn't.
  it('a segmented control joins the one tab stop, arrows move without checking; a radio group stays out', async () => {
    const onValueChange = rs.fn();
    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem data-testid='cut'>Cut</ToolbarItem>
        <SegmentedControl aria-label='View' defaultValue='list' onValueChange={onValueChange}>
          <SegmentedControlItem value='list' data-testid='list'>
            List
          </SegmentedControlItem>
          <SegmentedControlItem value='grid' data-testid='grid'>
            Grid
          </SegmentedControlItem>
        </SegmentedControl>
        <RadioGroup aria-label='Size' defaultValue='s'>
          <RadioGroupItem value='s' data-testid='size-s'>
            S
          </RadioGroupItem>
        </RadioGroup>
      </Toolbar>,
    );
    const stops = () => [...document.querySelectorAll('[tabindex="0"]')];
    expect(stops()).toEqual([screen.getByTestId('cut'), screen.getByTestId('size-s--input')]);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByTestId('grid--input')).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard(' ');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'grid',
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('the nested toggle group keeps its value: Space toggles, onValueChange(value, details)', async () => {
    const onValueChange = rs.fn();
    render(
      <Toolbar aria-label='Editor'>
        <ToggleGroup aria-label='Style' multiple onValueChange={onValueChange}>
          <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
          <ToggleGroupItem value='italic'>Italic</ToggleGroupItem>
        </ToggleGroup>
      </Toolbar>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight} ');
    expect(button('Italic')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Italic')).toHaveAttribute('data-pressed', '');
    expect(onValueChange).toHaveBeenLastCalledWith(
      ['italic'],
      expect.objectContaining({ reason: 'item-press' }),
    );
  });

  it('every item disabled (or the toolbar): no tab stop, nothing clicks, no error', async () => {
    const onClick = rs.fn();
    render(
      <>
        <Toolbar aria-label='A'>
          <ToolbarItem disabled onClick={onClick}>
            A
          </ToolbarItem>
        </Toolbar>
        <Toolbar aria-label='B' disabled data-testid='b'>
          <ToolbarItem onClick={onClick}>B</ToolbarItem>
          <ToggleGroup aria-label='Style'>
            <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
          </ToggleGroup>
        </Toolbar>
        <button type='button'>After</button>
      </>,
    );
    await userEvent.tab();
    expect(button('After')).toHaveFocus();
    await userEvent.click(button('A'));
    await userEvent.click(button('B'));
    await userEvent.click(button('Bold'));
    expect(onClick).not.toHaveBeenCalled();
    expect(button('Bold')).toHaveAttribute('aria-pressed', 'false');
    expect(button('B')).toBeDisabled();
    expect(button('Bold')).toBeDisabled();
    expect(screen.getByTestId('b')).toHaveAttribute('data-disabled', '');
  });

  it('loading disables the item and keeps the label footprint behind the loader', async () => {
    const onClick = rs.fn();
    render(
      <Toolbar aria-label='Editor'>
        <ToolbarItem loading onClick={onClick}>
          Save
        </ToolbarItem>
      </Toolbar>,
    );
    const item = screen.getByRole('button');
    expect(item).toBeDisabled();
    expect(item).toHaveAttribute('data-loading', 'true');
    await userEvent.click(item);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('vertical orientation marks the toolbar, lays it out as a column and moves on Up/Down', async () => {
    render(<Editor orientation='vertical' />);
    const bar = screen.getByTestId('bar');
    expect(bar).toHaveAttribute('aria-orientation', 'vertical');
    expect(bar.className).toContain('flex-col');
    expect(screen.getAllByRole('separator')[0]).toHaveAttribute('aria-orientation', 'horizontal');
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(button('Bold')).toHaveFocus();
  });
});

describe('Test ids, refs and props', () => {
  it('cascades test ids: bar, bar--item, bar--separator; an own test id wins', () => {
    render(
      <Toolbar aria-label='Editor' data-testid='bar'>
        <ToolbarItem>A</ToolbarItem>
        <ToolbarItem data-testid='mine'>B</ToolbarItem>
        <ToolbarSeparator />
      </Toolbar>,
    );
    expect(screen.getByTestId('bar')).toBe(screen.getByRole('toolbar'));
    expect(screen.getByTestId('bar--item')).toBe(button('A'));
    expect(screen.getByTestId('mine')).toBe(button('B'));
    expect(screen.getByTestId('bar--separator')).toBe(screen.getByRole('separator'));
  });

  it('renders no derived test id when the toolbar has none', () => {
    const { container } = render(<Editor data-testid={undefined} />);
    expect(container.querySelectorAll('[data-testid]:not([data-testid^="style"])')).toHaveLength(0);
  });

  it('a nested toggle group cascades its own test ids', () => {
    render(<Editor />);
    expect(screen.getAllByTestId('style--item')).toHaveLength(3);
  });

  it('ref lands on the toolbar div, the item button and the separator; className and style pass through', () => {
    const barRef = rs.fn();
    const itemRef = rs.fn();
    const separatorRef = rs.fn();
    render(
      <Toolbar aria-label='Editor' ref={barRef} className='mine' style={{ margin: 1 }}>
        <ToolbarItem ref={itemRef} className='own' style={{ padding: 2 }}>
          A
        </ToolbarItem>
        <ToolbarSeparator ref={separatorRef} className='line' />
      </Toolbar>,
    );
    expect(barRef).toHaveBeenCalledWith(screen.getByRole('toolbar'));
    expect(itemRef).toHaveBeenCalledWith(button('A'));
    expect(separatorRef).toHaveBeenCalledWith(screen.getByRole('separator'));
    expect(screen.getByRole('toolbar')).toHaveClass('mine');
    expect(screen.getByRole('toolbar')).toHaveStyle({ margin: '1px' });
    expect(button('A')).toHaveClass('own');
    expect(button('A')).toHaveStyle({ padding: '2px' });
    expect(screen.getByRole('separator')).toHaveClass('line');
  });

  it('asChild on the toolbar, an item and a separator', () => {
    render(
      <Toolbar aria-label='Editor' asChild>
        <nav>
          <ToolbarItem asChild>
            <a href='#a'>A</a>
          </ToolbarItem>
          <ToolbarSeparator asChild>
            <hr />
          </ToolbarSeparator>
        </nav>
      </Toolbar>,
    );
    expect(screen.getByRole('toolbar').tagName).toBe('NAV');
    expect(screen.getByRole('link').tabIndex).toBe(0);
    expect(screen.getByRole('separator').tagName).toBe('HR');
  });

  it('renders no data-part or data-scope', () => {
    const { container } = render(<Editor />);
    expect(container.querySelectorAll('[data-scope], [data-part]')).toHaveLength(0);
  });
});

describe('Members, fields and groups (roving scope)', () => {
  it('a ToggleButton in the toolbar shares its one tab stop and arrows, and still toggles', async () => {
    const onToggle = rs.fn();
    render(
      <>
        <Toolbar aria-label='Format'>
          <ToolbarItem>Cut</ToolbarItem>
          <ToggleButton aria-label='Wrap' onToggle={onToggle}>
            Wrap
          </ToggleButton>
        </Toolbar>
        <button type='button'>After</button>
      </>,
    );
    expect(stops()).toEqual([button('Cut')]);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Wrap')).toHaveFocus();
    await userEvent.keyboard(' ');
    expect(onToggle).toHaveBeenLastCalledWith(true, expect.anything());
    await userEvent.tab();
    expect(button('After')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(button('Wrap')).toHaveFocus();
  });

  it('a ToggleButton outside a toolbar keeps its own tab stop (no tabindex)', () => {
    render(<ToggleButton>Wrap</ToggleButton>);
    expect(button('Wrap')).not.toHaveAttribute('tabindex');
  });

  it('a ToolbarInput keeps the arrows that move its caret, drawn like Input', async () => {
    render(
      <Toolbar aria-label='Find' data-testid='bar'>
        <ToolbarItem>Prev</ToolbarItem>
        <ToolbarInput aria-label='Search' defaultValue='abc' />
        <ToolbarItem>Next</ToolbarItem>
      </Toolbar>,
    );
    const field = ofType(screen.getByRole('textbox', { name: 'Search' }), HTMLInputElement);
    expect(field).toHaveAttribute('data-testid', 'bar--input');
    expect(field.className).toContain('bg-component-input-bg');
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(field).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(field).toHaveFocus();
    expect(field.selectionStart).toBe(2);
    await userEvent.keyboard('{End}{ArrowRight}');
    expect(button('Next')).toHaveFocus();
  });

  it('a disabled ToolbarGroup disables its items and a ToggleGroup in it; the arrows skip them', async () => {
    render(
      <Toolbar aria-label='Editor' data-testid='bar'>
        <ToolbarItem>Cut</ToolbarItem>
        <ToolbarGroup aria-label='Style' disabled>
          <ToolbarItem>Clear</ToolbarItem>
          <ToggleGroup aria-label='Marks'>
            <ToggleGroupItem value='bold'>Bold</ToggleGroupItem>
          </ToggleGroup>
        </ToolbarGroup>
        <ToolbarItem>Help</ToolbarItem>
      </Toolbar>,
    );
    expect(screen.getByTestId('bar--group')).toHaveAttribute('data-disabled', '');
    expect(button('Clear')).toBeDisabled();
    expect(button('Bold')).toBeDisabled();
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(button('Help')).toHaveFocus();
  });
});
