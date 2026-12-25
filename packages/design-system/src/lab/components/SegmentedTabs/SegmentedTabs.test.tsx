// Ported from components/SegmentedTabs/SegmentedTabs.test.tsx: every scenario (all seven assert
// user-visible attributes or classes, none asserts Zag internals, so none is dropped; the two
// fullWidth ones checked the root's `[&_[data-part=list]]:w-full`, which the lab puts on the list
// and the triggers as `w-full`). The rest pins the lab API, look parity with every
// components/SegmentedTabs story, the pattern check and behavior the Ark version has.

import { type ComponentPropsWithRef, type ReactElement, type Ref, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../../../components/DropdownMenu';
import { NumericBadge } from '../../../components/NumericBadge';
import {
  SegmentedTabs as ArkSegmentedTabs,
  SegmentedTabsList as ArkSegmentedTabsList,
  SegmentedTabsTrigger as ArkSegmentedTabsTrigger,
} from '../../../components/SegmentedTabs';
import * as ArkStories from '../../../components/SegmentedTabs/SegmentedTabs.stories';
import { CircleDashed, Ellipsis } from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import { cn } from '../../../utils/cn';
import { defined } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import { OverflowList } from '../OverflowList';
import {
  SegmentedTabs,
  SegmentedTabsButton,
  SegmentedTabsContent,
  type SegmentedTabsContentProps,
  SegmentedTabsList,
  type SegmentedTabsListProps,
  type SegmentedTabsProps,
  SegmentedTabsSeparator,
  SegmentedTabsTrigger,
  SegmentedTabsTriggerButton,
  type SegmentedTabsTriggerProps,
  type SegmentedTabsValueChangeDetails,
  type SegmentedTabsValueChangeReason,
} from './index';

const renderSegmentedTabs = () =>
  render(
    <SegmentedTabs defaultValue='one'>
      <SegmentedTabsList>
        <SegmentedTabsTrigger value='one' data-analytics-id='SEG_TAB_ONE'>
          One
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='two' data-analytics-id='SEG_TAB_TWO'>
          Two
        </SegmentedTabsTrigger>
      </SegmentedTabsList>
      <SegmentedTabsContent value='one'>Body one</SegmentedTabsContent>
      <SegmentedTabsContent value='two'>Body two</SegmentedTabsContent>
    </SegmentedTabs>,
  );

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to each segmented-tabs trigger <button>', () => {
    renderSegmentedTabs();

    const tabOne = screen.getByRole('tab', { name: /one/i });
    const tabTwo = screen.getByRole('tab', { name: /two/i });

    expect(tabOne.tagName).toBe('BUTTON');
    expect(tabOne).toHaveAttribute('data-analytics-id', 'SEG_TAB_ONE');
    expect(tabTwo).toHaveAttribute('data-analytics-id', 'SEG_TAB_TWO');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'filters', segment: 'one' });

    render(
      <SegmentedTabs defaultValue='one'>
        <SegmentedTabsList>
          <SegmentedTabsTrigger
            value='one'
            data-analytics-id='SEG_TAB_ONE'
            data-analytics-props={payload}
          >
            One
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='one'>Body one</SegmentedTabsContent>
      </SegmentedTabs>,
    );

    const tab = screen.getByRole('tab', { name: /one/i });
    expect(tab).toHaveAttribute('data-analytics-id', 'SEG_TAB_ONE');
    expect(tab).toHaveAttribute('data-analytics-props', payload);
  });

  it('preserves data-analytics-id across segment selection changes', async () => {
    renderSegmentedTabs();

    const tabOne = screen.getByRole('tab', { name: /one/i });
    const tabTwo = screen.getByRole('tab', { name: /two/i });

    await userEvent.click(tabTwo);
    expect(tabOne).toHaveAttribute('data-analytics-id', 'SEG_TAB_ONE');
    expect(tabTwo).toHaveAttribute('data-analytics-id', 'SEG_TAB_TWO');

    await userEvent.click(tabOne);
    expect(tabOne).toHaveAttribute('data-analytics-id', 'SEG_TAB_ONE');
    expect(tabTwo).toHaveAttribute('data-analytics-id', 'SEG_TAB_TWO');
  });

  it('each trigger captures its own data-analytics-id via closest()', async () => {
    const captured = captureAnalyticsClicks();

    renderSegmentedTabs();

    await userEvent.click(screen.getByRole('tab', { name: /two/i }));
    await userEvent.click(screen.getByRole('tab', { name: /one/i }));

    expect(captured).toHaveBeenNthCalledWith(1, 'SEG_TAB_TWO');
    expect(captured).toHaveBeenNthCalledWith(2, 'SEG_TAB_ONE');
  });

  it('SegmentedTabsTriggerButton carries its own data-analytics-id distinct from the parent trigger', () => {
    render(
      <SegmentedTabs defaultValue='one'>
        <SegmentedTabsList>
          <SegmentedTabsTrigger value='one' data-analytics-id='SEG_TAB_ONE'>
            One
            <SegmentedTabsTriggerButton
              data-testid='trigger-button'
              data-analytics-id='SEG_TAB_ONE_MENU'
            />
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='one'>Body one</SegmentedTabsContent>
      </SegmentedTabs>,
    );

    const tab = screen.getByRole('tab', { name: /one/i });
    expect(tab).toHaveAttribute('data-analytics-id', 'SEG_TAB_ONE');

    const triggerButton = screen.getByTestId('trigger-button');
    expect(triggerButton).toHaveAttribute('data-analytics-id', 'SEG_TAB_ONE_MENU');
  });
});

describe('fullWidth', () => {
  const renderWithWidth = (fullWidth?: boolean) =>
    render(
      <SegmentedTabs defaultValue='one' fullWidth={fullWidth} data-testid='seg'>
        <SegmentedTabsList>
          <SegmentedTabsTrigger value='one'>One</SegmentedTabsTrigger>
        </SegmentedTabsList>
      </SegmentedTabs>,
    );

  it('hugs its content by default', () => {
    renderWithWidth();

    expect(screen.getByTestId('seg--list')).toHaveClass('w-fit');
    expect(screen.getByTestId('seg--trigger')).not.toHaveClass('w-full');
  });

  it('stretches the list only when fullWidth is true', () => {
    renderWithWidth(true);

    expect(screen.getByTestId('seg--list')).toHaveClass('w-full');
    expect(screen.getByTestId('seg--list')).not.toHaveClass('w-fit');
    expect(screen.getByTestId('seg--trigger')).toHaveClass('w-full');
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Pins = [
      Equals<SegmentedTabsProps['value'], string | null | undefined>,
      Equals<SegmentedTabsProps['defaultValue'], string | null | undefined>,
      Equals<
        SegmentedTabsProps['onValueChange'],
        ((value: string, details: SegmentedTabsValueChangeDetails) => void) | undefined
      >,
      Equals<SegmentedTabsValueChangeReason, 'item-press' | 'list-navigation' | 'imperative'>,
      Equals<SegmentedTabsValueChangeDetails['reason'], SegmentedTabsValueChangeReason>,
      Equals<SegmentedTabsContentProps['keepMounted'], boolean | undefined>,
      Equals<SegmentedTabsProps['activationMode'], 'automatic' | 'manual' | undefined>,
      Equals<SegmentedTabsProps['fullWidth'], boolean | undefined>,
      Equals<SegmentedTabsProps['disabled'], boolean | undefined>,
      Equals<SegmentedTabsProps['asChild'], boolean | undefined>,
      Equals<SegmentedTabsProps['data-testid'], string | undefined>,
      Equals<SegmentedTabsProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<'onChange' extends keyof SegmentedTabsProps ? true : false, false>,
      Equals<'size' | 'variant' extends keyof SegmentedTabsProps ? true : false, false>,
      Equals<'lazyMount' | 'unmountOnExit' extends keyof SegmentedTabsProps ? true : false, false>,
      Equals<SegmentedTabsListProps, ComponentPropsWithRef<'div'> & { asChild?: boolean }>,
      Equals<SegmentedTabsTriggerProps['value'], string>,
      Equals<SegmentedTabsTriggerProps['disabled'], boolean | undefined>,
      Equals<SegmentedTabsTriggerProps['indicator'], boolean | undefined>,
      Equals<SegmentedTabsTriggerProps['ref'], Ref<HTMLButtonElement> | undefined>,
      Equals<SegmentedTabsTriggerProps['data-testid'], string | undefined>,
      Equals<SegmentedTabsContentProps['value'], string>,
      Equals<SegmentedTabsContentProps['ref'], Ref<HTMLDivElement> | undefined>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('segmented-tabs-api: the unkeyed details name, lazyMount / unmountOnExit and the trigger button as are gone', () => {
    // SegmentedTabsChangeDetails → SegmentedTabsValueChangeDetails: the index names every export,
    // and not this one.
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(
      /\bSegmentedTabsChangeDetails\b/,
    );
    // lazyMount is removed (children mount on selection); unmountOnExit is removed (keepMounted on
    // each SegmentedTabsContent); one polymorphism prop per part: no `as` (R223), the part keeps
    // asChild.
    const gone: [
      HasKey<SegmentedTabsProps, 'lazyMount'>,
      HasKey<SegmentedTabsProps, 'unmountOnExit'>,
      HasKey<ComponentPropsWithRef<typeof SegmentedTabsTriggerButton>, 'as'>,
    ] = [false, false, false];
    expect(gone).toEqual([false, false, false]);
  });

  it('SegmentedTabsContent keepMounted keeps a visited panel mounted (R207)', async () => {
    render(
      <SegmentedTabs defaultValue='a'>
        <SegmentedTabsList aria-label='Sections'>
          <SegmentedTabsTrigger value='a'>Tab a</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='b'>Tab b</SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='a' keepMounted>
          <input data-testid='input-a' aria-label='Field a' />
        </SegmentedTabsContent>
        <SegmentedTabsContent value='b' keepMounted>
          <input data-testid='input-b' aria-label='Field b' />
        </SegmentedTabsContent>
      </SegmentedTabs>,
    );
    expect(screen.queryByTestId('input-b')).toBeNull();
    await userEvent.type(screen.getByTestId('input-a'), 'kept');
    await userEvent.click(screen.getByRole('tab', { name: 'Tab b' }));
    expect(screen.getByTestId('input-a').closest('[role="tabpanel"]')).toHaveAttribute('hidden');
    await userEvent.click(screen.getByRole('tab', { name: 'Tab a' }));
    expect(screen.getByTestId('input-a')).toHaveValue('kept');
  });
});

const frameworks = ['react', 'vue', 'solid', 'svelte'] as const;
const names = { react: 'React', vue: 'Vue', solid: 'Solid', svelte: 'Svelte' };

const panels = frameworks.map(key => (
  <SegmentedTabsContent key={key} value={key}>
    {names[key]} Content
  </SegmentedTabsContent>
));

const actionMenu = (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <SegmentedTabsTriggerButton />
    </DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem>Action 1</DropdownMenuItem>
      <DropdownMenuItem>Action 2</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

function ControlledLab() {
  const [value, setValue] = useState<string | null>('vue');
  return (
    <SegmentedTabs value={value} onValueChange={setValue}>
      <SegmentedTabsList>
        {frameworks.map(key => (
          <SegmentedTabsTrigger key={key} value={key}>
            {names[key]}
          </SegmentedTabsTrigger>
        ))}
      </SegmentedTabsList>
      {panels}
    </SegmentedTabs>
  );
}

const overflowTabs = [
  'React',
  'Vue',
  'Solid',
  'Svelte',
  'Angular',
  'Preact',
  'Qwik',
  'Lit',
  'Ember',
  'Alpine',
].map(label => ({ value: label.toLowerCase(), label }));

function OverflowLab() {
  const [value, setValue] = useState<string | null>('react');
  return (
    <div className='w-480'>
      <SegmentedTabs data-testid='segmented-tabs' value={value} onValueChange={setValue}>
        <SegmentedTabsList className='w-full'>
          <OverflowList
            items={overflowTabs}
            itemRenderer={tab => (
              <SegmentedTabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </SegmentedTabsTrigger>
            )}
            overflowRenderer={hidden => (
              <DropdownMenu>
                <SegmentedTabsSeparator />
                <DropdownMenuTrigger asChild>
                  <SegmentedTabsButton
                    className={cn(
                      hidden.some(tab => tab.value === value) &&
                        'bg-bg-surface-3 text-text-primary shadow-sm',
                    )}
                  >
                    <Ellipsis />
                    More
                  </SegmentedTabsButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuRadioGroup
                    value={value ?? undefined}
                    onValueChange={details => setValue(details.value)}
                  >
                    {hidden.map(tab => (
                      <DropdownMenuRadioItem key={tab.value} value={tab.value}>
                        {tab.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          />
        </SegmentedTabsList>
        {overflowTabs.map(tab => (
          <SegmentedTabsContent key={tab.value} value={tab.value}>
            {tab.label} Content
          </SegmentedTabsContent>
        ))}
      </SegmentedTabs>
    </div>
  );
}

/** The lab version of every components/SegmentedTabs story, through the lab API. */
const labStories: Record<string, ReactElement> = {
  Basic: (
    <SegmentedTabs defaultValue='react' data-testid='segmented-tabs'>
      <SegmentedTabsList>
        {frameworks.map(key => (
          <SegmentedTabsTrigger key={key} value={key}>
            {names[key]}
          </SegmentedTabsTrigger>
        ))}
      </SegmentedTabsList>
      {panels}
    </SegmentedTabs>
  ),
  Disabled: (
    <SegmentedTabs defaultValue='react'>
      <SegmentedTabsList>
        {frameworks.map(key => (
          <SegmentedTabsTrigger key={key} value={key} disabled={key === 'react'}>
            {names[key]}
          </SegmentedTabsTrigger>
        ))}
      </SegmentedTabsList>
      {panels}
    </SegmentedTabs>
  ),
  WithNumericBadge: (
    <SegmentedTabs defaultValue='react'>
      <SegmentedTabsList>
        <SegmentedTabsTrigger value='react'>React</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='vue'>
          Vue
          <NumericBadge>1</NumericBadge>
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='solid'>Solid</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='svelte'>Svelte</SegmentedTabsTrigger>
      </SegmentedTabsList>
      {panels}
    </SegmentedTabs>
  ),
  WithIcons: (
    <SegmentedTabs defaultValue='react'>
      <SegmentedTabsList>
        <SegmentedTabsTrigger value='react'>
          <CircleDashed />
          React
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='vue'>
          <CircleDashed />
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='solid'>
          <CircleDashed />
          Solid
          <NumericBadge>1</NumericBadge>
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='svelte'>
          <CircleDashed />
          <NumericBadge>1</NumericBadge>
        </SegmentedTabsTrigger>
      </SegmentedTabsList>
      {panels}
    </SegmentedTabs>
  ),
  WithContextAction: (
    <SegmentedTabs defaultValue='react'>
      <SegmentedTabsList>
        <SegmentedTabsTrigger value='react'>
          React
          {actionMenu}
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='vue'>
          Vue
          <NumericBadge>1</NumericBadge>
          {actionMenu}
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='solid'>
          Solid
          {actionMenu}
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='svelte'>
          Svelte
          {actionMenu}
        </SegmentedTabsTrigger>
      </SegmentedTabsList>
      {panels}
    </SegmentedTabs>
  ),
  WithSeparator: (
    <SegmentedTabs defaultValue='react'>
      <SegmentedTabsList>
        <SegmentedTabsTrigger value='react'>React</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='vue'>
          Vue
          <NumericBadge>1</NumericBadge>
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='svelte'>Svelte</SegmentedTabsTrigger>
        <SegmentedTabsSeparator />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SegmentedTabsButton>
              <Ellipsis />
              More
            </SegmentedTabsButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Action 1</DropdownMenuItem>
            <DropdownMenuItem>Action 2</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SegmentedTabsList>
      {panels}
    </SegmentedTabs>
  ),
  WithIndicator: (
    <SegmentedTabs defaultValue='all'>
      <SegmentedTabsList>
        <SegmentedTabsTrigger value='all'>All Attacks</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='critical' indicator>
          Critical
        </SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='api'>API Abuse</SegmentedTabsTrigger>
        <SegmentedTabsTrigger value='custom' indicator>
          Custom View
        </SegmentedTabsTrigger>
      </SegmentedTabsList>
      <SegmentedTabsContent value='all'>All Attacks Content</SegmentedTabsContent>
      <SegmentedTabsContent value='critical'>Critical Content</SegmentedTabsContent>
      <SegmentedTabsContent value='api'>API Abuse Content</SegmentedTabsContent>
      <SegmentedTabsContent value='custom'>Custom View Content</SegmentedTabsContent>
    </SegmentedTabs>
  ),
  FullWidth: (
    <div className='min-w-800'>
      <SegmentedTabs defaultValue='react' fullWidth>
        <SegmentedTabsList>
          {frameworks.map(key => (
            <SegmentedTabsTrigger key={key} value={key}>
              {names[key]}
            </SegmentedTabsTrigger>
          ))}
        </SegmentedTabsList>
        {panels}
      </SegmentedTabs>
    </div>
  ),
  Controlled: <ControlledLab />,
  Overflow: <OverflowLab />,
};

const arkStories = Object.keys(ArkStories)
  .filter(name => name !== 'default')
  .map(name => [name, storyComponent(ArkStories, name)] as const);

describe('Look parity with components/SegmentedTabs', () => {
  it('has a lab case for every Ark story', () => {
    expect(Object.keys(labStories).sort()).toEqual(arkStories.map(([name]) => name).sort());
  });

  for (const [name, ArkStory] of arkStories) {
    it(`${name}: every slot has the classes and state attributes of the Ark story`, async () => {
      const lab = defined(labStories[name], name);
      expect(await lookParity(lab, <ArkStory />)).toBe('');
    });
  }

  it('the selected pill has the Ark indicator classes', () => {
    const { container: lab, unmount } = render(
      <SegmentedTabs defaultValue='1' data-testid='seg'>
        <SegmentedTabsList>
          <SegmentedTabsTrigger value='1'>One</SegmentedTabsTrigger>
        </SegmentedTabsList>
      </SegmentedTabs>,
    );
    const labClass = lab.querySelector('[data-testid="seg--indicator"]')?.className;
    unmount();
    const { container: ark } = render(
      <ArkSegmentedTabs defaultValue='1'>
        <ArkSegmentedTabsList>
          <ArkSegmentedTabsTrigger value='1'>One</ArkSegmentedTabsTrigger>
        </ArkSegmentedTabsList>
      </ArkSegmentedTabs>,
    );
    const arkClass = ark.querySelector('[data-part="indicator"]')?.className;
    expect(labClass).toBeDefined();
    expect(labClass?.split(' ').sort()).toEqual(arkClass?.split(' ').sort());
  });
});

const tab = (name: string) => screen.getByRole('tab', { name });
const stops = () => screen.getAllByRole('tab').filter(el => el.tabIndex === 0);

function Fixture(props: Partial<SegmentedTabsProps> & { disabledTab?: string }) {
  const { disabledTab, ...rest } = props;
  return (
    <SegmentedTabs data-testid='seg' {...rest}>
      <SegmentedTabsList aria-label='Scope'>
        {['a', 'b', 'c'].map(key => (
          <SegmentedTabsTrigger key={key} value={key} disabled={key === disabledTab}>
            Tab {key}
          </SegmentedTabsTrigger>
        ))}
      </SegmentedTabsList>
      {['a', 'b', 'c'].map(key => (
        <SegmentedTabsContent key={key} value={key}>
          Panel {key}
        </SegmentedTabsContent>
      ))}
    </SegmentedTabs>
  );
}

describe('Behavior', () => {
  it('passes checkPattern tabs', async () => {
    render(<Fixture defaultValue='a' />);
    await checkPattern(screen.getByTestId('seg'), 'tabs', { act });
  });

  it('has one tab stop, on the selected tab; arrows move and select', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue='b' onValueChange={onValueChange} />);
    expect(stops()).toEqual([tab('Tab b')]);
    act(() => tab('Tab b').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Tab c')).toHaveFocus();
    expect(tab('Tab c')).toHaveAttribute('aria-selected', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'c',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await userEvent.keyboard('{Home}');
    expect(tab('Tab a')).toHaveFocus();
  });

  it('manual activation moves focus with arrows and selects on Enter', async () => {
    render(<Fixture defaultValue='a' activationMode='manual' />);
    act(() => tab('Tab a').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Tab b')).toHaveFocus();
    expect(tab('Tab a')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Enter}');
    expect(tab('Tab b')).toHaveAttribute('aria-selected', 'true');
  });

  it('mounts only the selected panel, as Ark (lazyMount, unmountOnExit)', async () => {
    render(<Fixture defaultValue='a' />);
    expect(screen.getAllByTestId('seg--content')).toHaveLength(1);
    expect(screen.getByTestId('seg--content')).toHaveTextContent('Panel a');
    await userEvent.click(tab('Tab b'));
    expect(screen.getAllByTestId('seg--content')).toHaveLength(1);
    expect(screen.getByTestId('seg--content')).toHaveTextContent('Panel b');
  });

  it('controlled: onValueChange(value, details) and the value stays until the parent changes it', async () => {
    const onValueChange = rs.fn();
    const { rerender } = render(<Fixture value='a' onValueChange={onValueChange} />);
    await userEvent.click(tab('Tab b'));
    expect(onValueChange).toHaveBeenCalledWith(
      'b',
      expect.objectContaining({ reason: 'item-press' }),
    );
    expect(tab('Tab a')).toHaveAttribute('aria-selected', 'true');
    rerender(<Fixture value='b' onValueChange={onValueChange} />);
    expect(tab('Tab b')).toHaveAttribute('aria-selected', 'true');
  });

  it('details.cancel() vetoes an uncontrolled switch', async () => {
    const veto = (_value: string, details: SegmentedTabsValueChangeDetails) => details.cancel();
    render(<Fixture defaultValue='a' onValueChange={veto} />);
    await userEvent.click(tab('Tab b'));
    expect(tab('Tab a')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getAllByTestId('seg--content')[0]).toHaveTextContent('Panel a');
  });

  it('nothing selected (value null): the first enabled tab takes Tab', () => {
    render(<Fixture value={null} disabledTab='a' />);
    expect(stops()).toEqual([tab('Tab b')]);
    expect(screen.queryAllByRole('tab', { selected: true })).toEqual([]);
  });

  it('a value no tab has: nothing selected, no tab takes Tab (as Ark), value kept', () => {
    const onValueChange = rs.fn();
    render(<Fixture value='missing' onValueChange={onValueChange} />);
    expect(stops()).toEqual([]);
    expect(screen.queryAllByRole('tab', { selected: true })).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('disabled on SegmentedTabs disables every trigger: Tab skips them to the panel, no change', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue='a' disabled onValueChange={onValueChange} />);
    for (const el of screen.getAllByRole('tab')) {
      expect(el).toBeDisabled();
      expect(el).toHaveAttribute('data-disabled', '');
    }
    await userEvent.tab();
    expect(screen.getByRole('tabpanel')).toHaveFocus();
    await userEvent.click(tab('Tab b'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('a disabled selected tab is still the one tab stop: Tab skips the tabs to its panel (as Ark)', async () => {
    render(<Fixture defaultValue='a' disabledTab='a' />);
    await userEvent.tab();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Panel a');
    expect(screen.getByRole('tabpanel')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(document.body).toHaveFocus();
  });

  it('triggers are type=button: pressing one inside a form does not submit it', async () => {
    const onSubmit = rs.fn();
    render(
      <form onSubmit={onSubmit}>
        <Fixture defaultValue='a' />
      </form>,
    );
    for (const el of screen.getAllByRole('tab')) expect(el).toHaveAttribute('type', 'button');
    await userEvent.click(tab('Tab b'));
    await userEvent.keyboard('{Enter}');
    expect(tab('Tab b')).toHaveAttribute('aria-selected', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('arrows wrap at the ends; End and Home jump', async () => {
    render(<Fixture defaultValue='a' />);
    act(() => tab('Tab a').focus());
    await userEvent.keyboard('{ArrowLeft}');
    expect(tab('Tab c')).toHaveFocus();
    expect(tab('Tab c')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Tab a')).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(tab('Tab c')).toHaveFocus();
  });

  it('a disabled trigger is skipped by the arrows', async () => {
    render(<Fixture defaultValue='a' disabledTab='b' />);
    act(() => tab('Tab a').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Tab c')).toHaveFocus();
  });

  it('the trigger button selects nothing on its own and stays out of the Tab order', () => {
    render(
      <SegmentedTabs defaultValue='one' data-testid='seg'>
        <SegmentedTabsList aria-label='Scope'>
          <SegmentedTabsTrigger value='one'>
            One
            <SegmentedTabsTriggerButton />
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
      </SegmentedTabs>,
    );
    const button = screen.getByTestId('seg--trigger-button');
    expect(button).toHaveAttribute('tabindex', '-1');
    expect(button).toHaveAttribute('data-slot', 'segmented-tabs-trigger-button');
  });

  it('cascades test ids as today', () => {
    render(
      <SegmentedTabs defaultValue='1' data-testid='seg'>
        <SegmentedTabsList>
          <SegmentedTabsTrigger value='1'>
            One
            <SegmentedTabsTriggerButton />
          </SegmentedTabsTrigger>
          <SegmentedTabsSeparator />
          <SegmentedTabsButton>More</SegmentedTabsButton>
        </SegmentedTabsList>
        <SegmentedTabsContent value='1'>Content</SegmentedTabsContent>
      </SegmentedTabs>,
    );
    expect(screen.getByTestId('seg')).toHaveAttribute('data-slot', 'tabs');
    expect(screen.getByTestId('seg--list')).toBe(screen.getByRole('tablist'));
    expect(screen.getByTestId('seg--trigger')).toBe(screen.getByRole('tab'));
    expect(screen.getByTestId('seg--content')).toBe(screen.getByRole('tabpanel'));
    for (const slot of ['trigger-button', 'separator', 'button']) {
      expect(screen.getByTestId(`seg--${slot}`)).toBeInTheDocument();
    }
  });

  it('without a root test id renders no test ids', () => {
    const { container } = render(<ControlledLab />);
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('ref and consumer props land on the tablist, the tab and the tabpanel', () => {
    const refs = { root: rs.fn(), list: rs.fn(), tab: rs.fn(), panel: rs.fn() };
    render(
      <SegmentedTabs defaultValue='1' ref={refs.root}>
        <SegmentedTabsList ref={refs.list} aria-label='Scope' data-analytics-id='LIST'>
          <SegmentedTabsTrigger value='1' ref={refs.tab}>
            One
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='1' ref={refs.panel} data-analytics-id='PANEL'>
          Content
        </SegmentedTabsContent>
      </SegmentedTabs>,
    );
    expect(refs.root).toHaveBeenCalledWith(screen.getByRole('tablist').parentElement);
    expect(refs.list).toHaveBeenCalledWith(screen.getByRole('tablist'));
    expect(refs.tab).toHaveBeenCalledWith(screen.getByRole('tab'));
    expect(refs.panel).toHaveBeenCalledWith(screen.getByRole('tabpanel'));
    expect(screen.getByRole('tablist')).toHaveAttribute('data-analytics-id', 'LIST');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('data-analytics-id', 'PANEL');
    expect(screen.getByRole('tablist')).toHaveAccessibleName('Scope');
  });

  it('asChild trigger renders the consumer element with tab semantics', async () => {
    render(
      <SegmentedTabs defaultValue='1'>
        <SegmentedTabsList aria-label='Scope'>
          <SegmentedTabsTrigger value='1'>One</SegmentedTabsTrigger>
          <SegmentedTabsTrigger value='2' asChild>
            <a href='#two'>Two</a>
          </SegmentedTabsTrigger>
        </SegmentedTabsList>
        <SegmentedTabsContent value='2'>Two</SegmentedTabsContent>
      </SegmentedTabs>,
    );
    const link = tab('Two');
    expect(link.tagName).toBe('A');
    await userEvent.click(link);
    expect(link).toHaveAttribute('aria-selected', 'true');
  });

  it('the pill takes the selected tab rect and follows the selection', async () => {
    render(<Fixture defaultValue='a' />);
    const rects: Record<string, [number, number]> = { a: [4, 40], b: [44, 50], c: [94, 30] };
    for (const [key, [left, width]] of Object.entries(rects)) {
      Object.defineProperty(tab(`Tab ${key}`), 'offsetLeft', { value: left });
      Object.defineProperty(tab(`Tab ${key}`), 'offsetWidth', { value: width });
      Object.defineProperty(tab(`Tab ${key}`), 'offsetHeight', { value: 28 });
    }
    await userEvent.click(tab('Tab b'));
    const pill = screen.getByTestId('seg--indicator');
    expect(pill).not.toHaveAttribute('hidden');
    expect(pill.style.getPropertyValue('--left')).toBe('44px');
    expect(pill.style.getPropertyValue('--width')).toBe('50px');
    expect(pill.style.getPropertyValue('--height')).toBe('28px');
    await userEvent.click(tab('Tab c'));
    expect(pill.style.getPropertyValue('--left')).toBe('94px');
  });
});
