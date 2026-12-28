// Ported from components/Tabs/Tabs.test.tsx: every scenario (all four assert user-visible
// attributes, none asserts Zag internals, so none is dropped). The rest pins the lab API, look
// parity with every components/Tabs story, the pattern check and behavior the Ark version has.

import { type ComponentPropsWithRef, type ReactElement, type Ref, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { checkPattern } from '@wallarm-org/behaviors/testing';

import { Button } from '../../../components/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/DropdownMenu';
import { NumericBadge } from '../../../components/NumericBadge';
import { VStack } from '../../../components/Stack';
import {
  Tabs as ArkTabs,
  TabsButton as ArkTabsButton,
  TabsContent as ArkTabsContent,
  TabsLineActions as ArkTabsLineActions,
  TabsList as ArkTabsList,
  TabsSeparator as ArkTabsSeparator,
  TabsTrigger as ArkTabsTrigger,
} from '../../../components/Tabs';
import * as ArkStories from '../../../components/Tabs/Tabs.stories';
import type {
  TabsSize as DsTabsSize,
  TabsVariant as DsTabsVariant,
} from '../../../components/Tabs/types';
import { CircleDashed, Earth, Ellipsis, LayoutDashboard, Search } from '../../../icons';
import { captureAnalyticsClicks } from '../../../testUtils/captureAnalyticsClicks';
import type { TestableProps } from '../../../utils/testId';
import { defined } from '../../testing/dom';
import { storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals, HasKey } from '../../testing/typeEquals';
import {
  Tabs,
  TabsButton,
  type TabsButtonProps,
  TabsContent,
  type TabsContentProps,
  TabsLineActions,
  TabsList,
  type TabsListProps,
  type TabsProps,
  TabsSeparator,
  type TabsSize,
  TabsTrigger,
  type TabsTriggerProps,
  type TabsValueChangeDetails,
  type TabsValueChangeReason,
  type TabsVariant,
} from './index';

const renderTabs = () =>
  render(
    <Tabs defaultValue='one'>
      <TabsList>
        <TabsTrigger value='one' data-analytics-id='OPEN_TAB_ONE'>
          One
        </TabsTrigger>
        <TabsTrigger value='two' data-analytics-id='OPEN_TAB_TWO'>
          Two
        </TabsTrigger>
      </TabsList>
      <TabsContent value='one'>Body one</TabsContent>
      <TabsContent value='two'>Body two</TabsContent>
    </Tabs>,
  );

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to each tab trigger <button>', () => {
    renderTabs();

    const tabOne = screen.getByRole('tab', { name: /one/i });
    const tabTwo = screen.getByRole('tab', { name: /two/i });

    expect(tabOne.tagName).toBe('BUTTON');
    expect(tabOne).toHaveAttribute('data-analytics-id', 'OPEN_TAB_ONE');
    expect(tabTwo).toHaveAttribute('data-analytics-id', 'OPEN_TAB_TWO');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'docs', tab: 'one' });

    render(
      <Tabs defaultValue='one'>
        <TabsList>
          <TabsTrigger value='one' data-analytics-id='OPEN_TAB_ONE' data-analytics-props={payload}>
            One
          </TabsTrigger>
        </TabsList>
        <TabsContent value='one'>Body one</TabsContent>
      </Tabs>,
    );

    const tab = screen.getByRole('tab', { name: /one/i });
    expect(tab).toHaveAttribute('data-analytics-id', 'OPEN_TAB_ONE');
    expect(tab).toHaveAttribute('data-analytics-props', payload);
  });

  it('preserves data-analytics-id across tab selection changes', async () => {
    renderTabs();

    const tabOne = screen.getByRole('tab', { name: /one/i });
    const tabTwo = screen.getByRole('tab', { name: /two/i });

    await userEvent.click(tabTwo);
    expect(tabOne).toHaveAttribute('data-analytics-id', 'OPEN_TAB_ONE');
    expect(tabTwo).toHaveAttribute('data-analytics-id', 'OPEN_TAB_TWO');

    await userEvent.click(tabOne);
    expect(tabOne).toHaveAttribute('data-analytics-id', 'OPEN_TAB_ONE');
    expect(tabTwo).toHaveAttribute('data-analytics-id', 'OPEN_TAB_TWO');
  });

  it('each tab trigger captures its own data-analytics-id via closest()', async () => {
    const captured = captureAnalyticsClicks();

    renderTabs();

    await userEvent.click(screen.getByRole('tab', { name: /two/i }));
    await userEvent.click(screen.getByRole('tab', { name: /one/i }));

    expect(captured).toHaveBeenNthCalledWith(1, 'OPEN_TAB_TWO');
    expect(captured).toHaveBeenNthCalledWith(2, 'OPEN_TAB_ONE');
  });
});

describe('Controlled', () => {
  it('takes no default when controlled, so the behavior does not warn', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <Tabs value='a'>
        <TabsList>
          <TabsTrigger value='a'>A</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    expect(warn.mock.calls.flat().join(' ')).not.toContain('WDS-B003');
    warn.mockRestore();
  });
});

describe('Props', () => {
  it('pins the public props of every part, with no third-party type', () => {
    type Pins = [
      Equals<TabsProps['value'], string | null | undefined>,
      Equals<TabsProps['defaultValue'], string | null | undefined>,
      Equals<
        TabsProps['onValueChange'],
        ((value: string, details: TabsValueChangeDetails) => void) | undefined
      >,
      Equals<TabsValueChangeReason, 'item-press' | 'list-navigation' | 'imperative'>,
      Equals<TabsValueChangeDetails['reason'], TabsValueChangeReason>,
      Equals<TabsSize, DsTabsSize>,
      Equals<TabsVariant, DsTabsVariant>,
      Equals<TabsContentProps['keepMounted'], boolean | undefined>,
      Equals<TabsProps['activationMode'], 'automatic' | 'manual' | undefined>,
      Equals<TabsProps['size'], 'small' | 'medium' | undefined>,
      Equals<TabsProps['variant'], 'default' | 'grayscale' | undefined>,
      Equals<TabsProps['disabled'], boolean | undefined>,
      Equals<TabsProps['asChild'], boolean | undefined>,
      Equals<TabsProps['data-testid'], string | undefined>,
      Equals<TabsProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<'onChange' extends keyof TabsProps ? true : false, false>,
      Equals<'lazyMount' | 'unmountOnExit' extends keyof TabsProps ? true : false, false>,
      Equals<TabsListProps, ComponentPropsWithRef<'div'> & TestableProps & { asChild?: boolean }>,
      Equals<TabsTriggerProps['value'], string>,
      Equals<TabsTriggerProps['disabled'], boolean | undefined>,
      Equals<TabsTriggerProps['ref'], Ref<HTMLButtonElement> | undefined>,
      Equals<TabsTriggerProps['data-testid'], string | undefined>,
      Equals<TabsContentProps['value'], string>,
      Equals<TabsContentProps['ref'], Ref<HTMLDivElement> | undefined>,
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
    ];
    expect(pins.every(Boolean)).toBe(true);
  });

  it('tabs-api: the unkeyed details name, lazyMount / unmountOnExit and TabsButton as are gone', () => {
    // TabsChangeDetails → TabsValueChangeDetails: the index names every export, not it.
    expect(readFileSync(join(__dirname, 'index.ts'), 'utf8')).not.toMatch(/\bTabsChangeDetails\b/);
    const gone: [
      // lazyMount is removed (children mount on selection)
      HasKey<TabsProps, 'lazyMount'>,
      // unmountOnExit is removed (keepMounted on each TabsContent)
      HasKey<TabsProps, 'unmountOnExit'>,
      // one polymorphism prop per part: TabsButton has no `as` (R223)
      HasKey<TabsButtonProps, 'as'>,
    ] = [false, false, false];
    expect(gone).toEqual([false, false, false]);
  });
});

const panels = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <TabsContent key={String(index + 1)} value={String(index + 1)}>
      Content for Tab {index + 1}
    </TabsContent>
  ));

const moreMenu = (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <TabsButton>
        <Ellipsis />
        More
      </TabsButton>
    </DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem>Action 1</DropdownMenuItem>
      <DropdownMenuItem>Action 2</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

function ControlledLab() {
  const [value, setValue] = useState('1');
  return (
    <Tabs value={value} onValueChange={setValue}>
      <TabsList>
        <TabsTrigger value='1'>Tab 1</TabsTrigger>
        <TabsTrigger value='2'>Tab 2</TabsTrigger>
        <TabsTrigger value='3'>Tab 3</TabsTrigger>
      </TabsList>
      {panels(3)}
    </Tabs>
  );
}

const three = (label = (key: number) => `Tab ${key}`) =>
  [1, 2, 3].map(key => (
    <TabsTrigger key={key} value={String(key)}>
      {label(key)}
    </TabsTrigger>
  ));

/** The lab version of every components/Tabs story, through the lab API. */
const labStories: Record<string, ReactElement> = {
  Basic: (
    <div className='w-600'>
      <Tabs defaultValue='1' data-testid='tabs'>
        <TabsList>{three()}</TabsList>
        {panels(3)}
      </Tabs>
    </div>
  ),
  Variants: (
    <div className='w-600'>
      <VStack gap={32}>
        <Tabs defaultValue='1'>
          <TabsList>{three(key => `Tab ${key} (Default)`)}</TabsList>
          {panels(3)}
        </Tabs>
        <Tabs defaultValue='1' variant='grayscale'>
          <TabsList>{three(key => `Tab ${key} (Grayscale)`)}</TabsList>
          {panels(3)}
        </Tabs>
      </VStack>
    </div>
  ),
  Icons: (
    <div className='w-600'>
      <Tabs defaultValue='1'>
        <TabsList>
          <TabsTrigger value='1'>
            <CircleDashed />
            Tab 1
          </TabsTrigger>
          <TabsTrigger value='2'>
            Tab 2
            <CircleDashed />
          </TabsTrigger>
          <TabsTrigger value='3'>
            <CircleDashed />
            Tab 3
            <CircleDashed />
          </TabsTrigger>
        </TabsList>
        {panels(3)}
      </Tabs>
    </div>
  ),
  IconsOnly: (
    <div className='w-600'>
      <Tabs defaultValue='1'>
        <TabsList>
          <TabsTrigger value='1'>
            <LayoutDashboard />
          </TabsTrigger>
          <TabsTrigger value='2'>
            <Search />
          </TabsTrigger>
          <TabsTrigger value='3'>
            <Earth />
          </TabsTrigger>
        </TabsList>
        {panels(3)}
      </Tabs>
    </div>
  ),
  Badge: (
    <div className='w-600'>
      <Tabs defaultValue='1'>
        <TabsList>
          <TabsTrigger value='1'>
            <CircleDashed />
            Tab 1<NumericBadge>2 </NumericBadge>
          </TabsTrigger>
          <TabsTrigger value='2'>
            Tab 2<NumericBadge>2 </NumericBadge>
          </TabsTrigger>
          <TabsTrigger value='3'>
            <CircleDashed />
            Tab 3
            <CircleDashed />
            <NumericBadge>2 </NumericBadge>
          </TabsTrigger>
        </TabsList>
        {panels(3)}
      </Tabs>
    </div>
  ),
  Sizes: (
    <div className='w-600'>
      <VStack gap={32}>
        <Tabs defaultValue='1' size='medium'>
          <TabsList>{three()}</TabsList>
          {panels(3)}
        </Tabs>
        <Tabs defaultValue='1' size='small'>
          <TabsList>{three()}</TabsList>
          {panels(3)}
        </Tabs>
      </VStack>
    </div>
  ),
  Scrollable: (
    <div className='w-400'>
      <Tabs defaultValue='1'>
        <TabsList>
          {Array.from({ length: 20 }, (_, index) => (
            <TabsTrigger key={String(index + 1)} value={String(index + 1)}>
              Tab {index + 1}
            </TabsTrigger>
          ))}
        </TabsList>
        {panels(20)}
      </Tabs>
    </div>
  ),
  Controlled: <ControlledLab />,
  Disabled: (
    <Tabs defaultValue='1'>
      <TabsList>
        <TabsTrigger value='1'>Tab 1</TabsTrigger>
        <TabsTrigger value='2' disabled>
          Tab 2 (Disabled)
        </TabsTrigger>
        <TabsTrigger value='3'>Tab 3</TabsTrigger>
        <TabsTrigger value='4'>Tab 4</TabsTrigger>
      </TabsList>
      {panels(4)}
    </Tabs>
  ),
  WithSeparator: (
    <div className='w-600'>
      <Tabs defaultValue='1'>
        <TabsList>
          {three()}
          <TabsSeparator />
          {moreMenu}
        </TabsList>
        {panels(3)}
      </Tabs>
    </div>
  ),
  WithLineActions: (
    <div className='w-600'>
      <Tabs defaultValue='1'>
        <TabsList>
          {three()}
          <TabsSeparator />
          {moreMenu}
          <TabsLineActions>
            <Button variant='ghost' color='neutral' size='medium'>
              <CircleDashed />
            </Button>
            <TabsSeparator mx={8} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant='secondary' color='brand' size='medium'>
                  <CircleDashed />
                  Button
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem>Action 1</DropdownMenuItem>
                <DropdownMenuItem>Action 2</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </TabsLineActions>
        </TabsList>
        {panels(3)}
      </Tabs>
    </div>
  ),
};

const arkStories = Object.keys(ArkStories)
  .filter(name => name !== 'default')
  .map(name => [name, storyComponent(ArkStories, name)] as const);

describe('Look parity with components/Tabs', () => {
  it('has a lab case for every Ark story', () => {
    expect(Object.keys(labStories).sort()).toEqual(arkStories.map(([name]) => name).sort());
  });

  for (const [name, ArkStory] of arkStories) {
    it(`${name}: every slot has the classes and state attributes of the Ark story`, async () => {
      const lab = defined(labStories[name], `lab story ${name}`);
      expect(await lookParity(lab, <ArkStory />)).toBe('');
    });
  }

  it('the underline indicator has the Ark classes for each variant', () => {
    for (const variant of ['default', 'grayscale'] as const) {
      const { container: lab, unmount } = render(
        <Tabs defaultValue='1' variant={variant}>
          <TabsList>
            <TabsTrigger value='1'>Tab 1</TabsTrigger>
          </TabsList>
        </Tabs>,
      );
      // oxlint-disable-next-line wds/no-data-slot-locator -- the indicator renders no test id, in the lab as in Ark; its slot is what both share
      const labClass = lab.querySelector('[data-slot="tabs-indicator"]')?.className;
      unmount();
      const { container: ark } = render(
        <ArkTabs defaultValue='1' variant={variant}>
          <ArkTabsList>
            <ArkTabsTrigger value='1'>Tab 1</ArkTabsTrigger>
          </ArkTabsList>
        </ArkTabs>,
      );
      const arkClass = ark.querySelector('[data-part="indicator"]')?.className;
      expect(labClass).toBeDefined();
      expect(labClass?.split(' ').sort()).toEqual(arkClass?.split(' ').sort());
    }
  });

  // These keep the components/Tabs markup (no data-slot), so lookParity sees only the parts an
  // Ark wrapper marks (a TabsButton under DropdownMenuTrigger); compare their whole subtree here.
  it('TabsButton, TabsSeparator and TabsLineActions look like Ark', () => {
    const looks = (root: HTMLElement) =>
      ['t--button', 't--separator', 't--line-actions'].map(id =>
        [...(root.querySelector(`[data-testid="${id}"]`)?.querySelectorAll('*') ?? [])]
          .concat(root.querySelector(`[data-testid="${id}"]`) ?? [])
          .map(el => el.className),
      );
    const { container: lab, unmount } = render(
      <Tabs defaultValue='1' data-testid='t'>
        <TabsList>
          <TabsTrigger value='1'>Tab 1</TabsTrigger>
          <TabsSeparator mx={8} />
          <TabsButton size='small'>More</TabsButton>
          <TabsLineActions>
            <span>Actions</span>
          </TabsLineActions>
        </TabsList>
      </Tabs>,
    );
    const labLooks = looks(lab);
    unmount();
    const { container: ark } = render(
      <ArkTabs defaultValue='1' data-testid='t'>
        <ArkTabsList>
          <ArkTabsTrigger value='1'>Tab 1</ArkTabsTrigger>
          <ArkTabsSeparator mx={8} />
          <ArkTabsButton size='small'>More</ArkTabsButton>
          <ArkTabsLineActions>
            <span>Actions</span>
          </ArkTabsLineActions>
        </ArkTabsList>
      </ArkTabs>,
    );
    expect(labLooks.every(list => list.length > 0)).toBe(true);
    expect(labLooks).toEqual(looks(ark));
  });
});

const tab = (name: string) => screen.getByRole('tab', { name });
const stops = () => screen.getAllByRole('tab').filter(el => el.tabIndex === 0);

function Fixture(props: Partial<TabsProps> & { disabledTab?: string }) {
  const { disabledTab, ...rest } = props;
  return (
    <Tabs data-testid='tabs' {...rest}>
      <TabsList aria-label='Sections'>
        {['a', 'b', 'c'].map(key => (
          <TabsTrigger key={key} value={key} disabled={key === disabledTab}>
            Tab {key}
          </TabsTrigger>
        ))}
      </TabsList>
      {['a', 'b', 'c'].map(key => (
        <TabsContent key={key} value={key}>
          Panel {key}
        </TabsContent>
      ))}
    </Tabs>
  );
}

describe('Behavior', () => {
  it('passes checkPattern tabs, except the one tab stop (every tab is one, as components/Tabs)', async () => {
    render(<Fixture defaultValue='a' />);
    await checkPattern(screen.getByTestId('tabs'), 'tabs', { act, exempt: ['tab stops'] });
  });

  it('every enabled tab is its own Tab stop, then the panel (as components/Tabs)', async () => {
    render(<Fixture defaultValue='a' disabledTab='b' />);
    await userEvent.tab();
    expect(tab('Tab a')).toHaveFocus();
    await userEvent.tab();
    expect(tab('Tab c')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('tabpanel')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(tab('Tab c')).toHaveFocus();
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

  it('arrows move and select, wrap at the ends, Home/End jump', async () => {
    const onValueChange = rs.fn();
    render(<Fixture defaultValue='b' onValueChange={onValueChange} />);
    act(() => tab('Tab b').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Tab c')).toHaveFocus();
    expect(tab('Tab c')).toHaveAttribute('aria-selected', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith(
      'c',
      expect.objectContaining({ reason: 'list-navigation' }),
    );
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Tab a')).toHaveFocus();
    expect(tab('Tab a')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{End}');
    expect(tab('Tab c')).toHaveFocus();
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
    expect(screen.getAllByTestId('tabs--content')).toHaveLength(1);
    expect(screen.getByTestId('tabs--content')).toHaveTextContent('Panel a');
    await userEvent.click(tab('Tab b'));
    expect(screen.getAllByTestId('tabs--content')).toHaveLength(1);
    expect(screen.getByTestId('tabs--content')).toHaveTextContent('Panel b');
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
    expect(screen.getByTestId('tabs--content')).toHaveTextContent('Panel b');
  });

  it('details.cancel() vetoes an uncontrolled switch', async () => {
    const veto = (_value: string, details: TabsValueChangeDetails) => details.cancel();
    render(<Fixture defaultValue='a' onValueChange={veto} />);
    await userEvent.click(tab('Tab b'));
    expect(tab('Tab a')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('tabs--content')).toHaveTextContent('Panel a');
  });

  it('a value no tab has: nothing selected, every tab still takes Tab, value kept', () => {
    const onValueChange = rs.fn();
    render(<Fixture value='missing' onValueChange={onValueChange} />);
    expect(stops()).toEqual(screen.getAllByRole('tab'));
    expect(screen.queryAllByRole('tab', { selected: true })).toEqual([]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('nothing selected (value null): every tab takes Tab', () => {
    render(<Fixture value={null} />);
    expect(stops()).toEqual(screen.getAllByRole('tab'));
    expect(screen.queryAllByRole('tab', { selected: true })).toEqual([]);
  });

  it('disabled on Tabs disables every trigger: Tab skips them to the panel, no change', async () => {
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

  it('a disabled trigger is skipped by the arrows', async () => {
    render(<Fixture defaultValue='a' disabledTab='b' />);
    act(() => tab('Tab a').focus());
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Tab c')).toHaveFocus();
  });

  it('cascades test ids as today, plus --tablist on the tablist', () => {
    render(
      <Tabs defaultValue='1' data-testid='tabs'>
        <TabsList>
          <TabsTrigger value='1'>Tab 1</TabsTrigger>
          <TabsSeparator />
          <TabsButton>More</TabsButton>
          <TabsLineActions>
            <span>Actions</span>
          </TabsLineActions>
        </TabsList>
        <TabsContent value='1'>Content</TabsContent>
      </Tabs>,
    );
    expect(screen.getByTestId('tabs')).toHaveAttribute('data-slot', 'tabs');
    expect(screen.getByTestId('tabs--list')).toContainElement(screen.getByRole('tablist'));
    expect(screen.getByTestId('tabs--tablist')).toBe(screen.getByRole('tablist'));
    expect(screen.getByTestId('tabs--trigger')).toBe(screen.getByRole('tab'));
    expect(screen.getByTestId('tabs--content')).toBe(screen.getByRole('tabpanel'));
    for (const slot of ['separator', 'button', 'line-actions']) {
      expect(screen.getByTestId(`tabs--${slot}`)).toBeInTheDocument();
    }
  });

  it('without a root test id renders no test ids', () => {
    const { container } = render(<ControlledLab />);
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
  });

  it('ref and consumer props land on the tablist, the tab and the tabpanel', () => {
    const refs = { list: rs.fn(), tab: rs.fn(), panel: rs.fn() };
    render(
      <Tabs defaultValue='1'>
        <TabsList ref={refs.list} aria-label='Sections' data-analytics-id='LIST'>
          <TabsTrigger value='1' ref={refs.tab}>
            Tab 1
          </TabsTrigger>
        </TabsList>
        <TabsContent value='1' ref={refs.panel} data-analytics-id='PANEL'>
          Content
        </TabsContent>
      </Tabs>,
    );
    expect(refs.list).toHaveBeenCalledWith(screen.getByRole('tablist'));
    expect(refs.tab).toHaveBeenCalledWith(screen.getByRole('tab'));
    expect(refs.panel).toHaveBeenCalledWith(screen.getByRole('tabpanel'));
    expect(screen.getByRole('tablist')).toHaveAttribute('data-analytics-id', 'LIST');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('data-analytics-id', 'PANEL');
    expect(screen.getByRole('tablist')).toHaveAccessibleName('Sections');
  });

  it('a consumer data-testid on TabsList lands on the tablist', () => {
    render(
      <Tabs defaultValue='1' data-testid='tabs'>
        <TabsList data-testid='nav'>
          <TabsTrigger value='1'>Tab 1</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    expect(screen.getByTestId('nav')).toBe(screen.getByRole('tablist'));
    expect(screen.getByTestId('tabs--list')).toContainElement(screen.getByRole('tablist'));
  });

  it('asChild trigger renders the consumer element with tab semantics', async () => {
    render(
      <Tabs defaultValue='1'>
        <TabsList aria-label='Sections'>
          <TabsTrigger value='1'>Tab 1</TabsTrigger>
          <TabsTrigger value='2' asChild>
            <a href='#two'>Tab 2</a>
          </TabsTrigger>
        </TabsList>
        <TabsContent value='2'>Two</TabsContent>
      </Tabs>,
    );
    const link = tab('Tab 2');
    expect(link.tagName).toBe('A');
    await userEvent.click(link);
    expect(link).toHaveAttribute('aria-selected', 'true');
  });

  it('the indicator takes the selected tab offsets and follows the selection', async () => {
    render(<Fixture defaultValue='a' />);
    const offsets: Record<string, [number, number]> = { a: [24, 40], b: [68, 50], c: [122, 30] };
    for (const [key, [left, width]] of Object.entries(offsets)) {
      Object.defineProperty(tab(`Tab ${key}`), 'offsetLeft', { value: left });
      Object.defineProperty(tab(`Tab ${key}`), 'offsetWidth', { value: width });
    }
    await userEvent.click(tab('Tab b'));
    const indicator = screen
      .getByRole('tablist')
      // oxlint-disable-next-line wds/no-data-slot-locator -- the indicator is a decorative part with no test id; its slot names it
      .querySelector<HTMLElement>('[data-slot="tabs-indicator"]');
    expect(indicator).not.toHaveAttribute('hidden');
    expect(indicator?.style.getPropertyValue('--left')).toBe('68px');
    expect(indicator?.style.getPropertyValue('--width')).toBe('50px');
    await userEvent.click(tab('Tab c'));
    expect(indicator?.style.getPropertyValue('--left')).toBe('122px');
  });

  it('the indicator re-measures when the selected tab itself resizes (as Ark)', () => {
    // A font or icon that loads late resizes the tab but not a fixed-width list.
    const observers: { callback: () => void; targets: Element[] }[] = [];
    const Original = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class implements ResizeObserver {
      targets: Element[] = [];
      constructor(callback: ResizeObserverCallback) {
        observers.push({ callback: () => callback([], this), targets: this.targets });
      }
      observe(el: Element) {
        this.targets.push(el);
      }
      unobserve(el: Element) {
        this.targets.splice(this.targets.indexOf(el), 1);
      }
      disconnect() {
        this.targets.length = 0;
      }
    };
    try {
      render(<Fixture defaultValue='a' />);
      expect(observers.some(o => o.targets.includes(tab('Tab a')))).toBe(true);
      Object.defineProperty(tab('Tab a'), 'offsetWidth', { value: 48 });
      act(() => {
        for (const o of observers) if (o.targets.includes(tab('Tab a'))) o.callback();
      });
      const indicator = screen
        .getByRole('tablist')
        // oxlint-disable-next-line wds/no-data-slot-locator -- the indicator is a decorative part with no test id; its slot names it
        .querySelector<HTMLElement>('[data-slot="tabs-indicator"]');
      expect(indicator?.style.getPropertyValue('--width')).toBe('48px');
    } finally {
      globalThis.ResizeObserver = Original;
    }
  });

  it('reveals an off-screen default selection and cascades test ids to the scroller parts (as components/Tabs)', () => {
    const scrollBy = rs.spyOn(HTMLElement.prototype, 'scrollBy').mockImplementation(() => {});
    rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute('data-testid') === 'last'
        ? new DOMRect(200, 0, 40, 20)
        : new DOMRect(0, 0, 100, 20);
    });
    try {
      render(
        <Tabs data-testid='tabs' defaultValue='last'>
          <TabsList>
            <TabsTrigger value='first'>First</TabsTrigger>
            <TabsTrigger value='last' data-testid='last'>
              Last
            </TabsTrigger>
          </TabsList>
        </Tabs>,
      );
      expect(scrollBy).toHaveBeenCalledWith({ left: 140, behavior: 'instant' });
      expect(screen.getByTestId('tabs--list-viewport')).toHaveAttribute('tabindex', '-1');
      expect(screen.getByTestId('tabs--list-indicator')).toBeInTheDocument();
      for (const side of ['previous', 'next']) {
        expect(screen.getByTestId(`tabs--list-${side}`)).toBeDisabled();
        expect(screen.getByTestId(`tabs--list-${side}`)).toHaveAttribute('tabindex', '-1');
      }
    } finally {
      rs.restoreAllMocks();
    }
  });
});

const KeepMountedFixture = ({ keepMounted }: { keepMounted?: boolean }) => (
  <Tabs defaultValue='a'>
    <TabsList aria-label='Sections'>
      <TabsTrigger value='a'>Tab a</TabsTrigger>
      <TabsTrigger value='b'>Tab b</TabsTrigger>
    </TabsList>
    <TabsContent value='a' keepMounted={keepMounted}>
      <input data-testid='input-a' aria-label='Field a' />
    </TabsContent>
    <TabsContent value='b' keepMounted={keepMounted}>
      <input data-testid='input-b' aria-label='Field b' />
    </TabsContent>
  </Tabs>
);

describe('TabsContent keepMounted (R207)', () => {
  it('a panel that holds a field is still a tab stop of its own (as Ark)', () => {
    render(<KeepMountedFixture />);
    expect(screen.getByTestId('input-a').closest('[role="tabpanel"]')).toHaveAttribute(
      'tabindex',
      '0',
    );
  });

  it('keeps the children mounted (hidden) after the first selection, so state survives', async () => {
    render(<KeepMountedFixture keepMounted />);
    expect(screen.queryByTestId('input-b')).toBeNull();
    await userEvent.type(screen.getByTestId('input-a'), 'kept');
    await userEvent.click(tab('Tab b'));
    const inputA = screen.getByTestId('input-a');
    expect(inputA.closest('[role="tabpanel"]')).toHaveAttribute('hidden');
    expect(screen.getByTestId('input-b')).toBeInTheDocument();
    await userEvent.click(tab('Tab a'));
    expect(screen.getByTestId('input-a')).toHaveValue('kept');
    expect(screen.getByTestId('input-b').closest('[role="tabpanel"]')).toHaveAttribute('hidden');
  });

  it('without keepMounted the children unmount when the panel is hidden', async () => {
    render(<KeepMountedFixture />);
    await userEvent.type(screen.getByTestId('input-a'), 'lost');
    await userEvent.click(tab('Tab b'));
    expect(screen.queryByTestId('input-a')).toBeNull();
    await userEvent.click(tab('Tab a'));
    expect(screen.getByTestId('input-a')).toHaveValue('');
  });

  it('matches components/Tabs unmountOnExit={false} step by step', async () => {
    const keys = ['a', 'b', 'c'];
    const steps = ['b', 'a', 'c', 'a'];
    const run = async (ui: ReactElement) => {
      const { unmount } = render(ui);
      const mounted = () => keys.map(key => screen.queryByTestId(`child-${key}`) !== null);
      const seen = [mounted()];
      for (const step of steps) {
        await userEvent.click(tab(`Tab ${step}`));
        seen.push(mounted());
      }
      unmount();
      return seen;
    };
    const ds = await run(
      <ArkTabs defaultValue='a' unmountOnExit={false}>
        <ArkTabsList>
          {keys.map(key => (
            <ArkTabsTrigger key={key} value={key}>
              Tab {key}
            </ArkTabsTrigger>
          ))}
        </ArkTabsList>
        {keys.map(key => (
          <ArkTabsContent key={key} value={key}>
            <span data-testid={`child-${key}`} />
          </ArkTabsContent>
        ))}
      </ArkTabs>,
    );
    const lab = await run(
      <Tabs defaultValue='a'>
        <TabsList aria-label='Sections'>
          {keys.map(key => (
            <TabsTrigger key={key} value={key}>
              Tab {key}
            </TabsTrigger>
          ))}
        </TabsList>
        {keys.map(key => (
          <TabsContent key={key} value={key} keepMounted>
            <span data-testid={`child-${key}`} />
          </TabsContent>
        ))}
      </Tabs>,
    );
    expect(ds[0]).toEqual([true, false, false]);
    expect(ds.at(-1)).toEqual([true, true, true]);
    expect(lab).toEqual(ds);
  });
});
