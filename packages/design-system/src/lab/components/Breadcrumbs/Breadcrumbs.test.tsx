// Lab-only checks; the DS tests run unchanged on the twin as `Breadcrumbs.ds.test.tsx`. The trail
// shares DS layout. Fold and scope menus use the lab DropdownMenu.
import { describe, expect, it } from '@rstest/core';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as DsIndex from '../../../components/Breadcrumbs';
import * as DsStories from '../../../components/Breadcrumbs/Breadcrumbs.stories';
import { labStory, renderStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as Stories from './Breadcrumbs.stories';
import * as LabIndex from './index';
import { Breadcrumbs, BreadcrumbsItem, BreadcrumbsScopeSwitcher } from './index';

const flush = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

const SCOPES = [
  { id: 'eu', label: 'EU Cloud', description: 'eu1.api.wallarm.com', href: '#eu' },
  { id: 'us', label: 'US Cloud', description: 'us1.api.wallarm.com', href: '#us' },
  { id: 'local', label: 'On-premise', href: '#local' },
];
const noop = () => undefined;

describe('Public API', () => {
  it('exports what the DS index exports; the native items are shared', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    for (const name of [
      'BreadcrumbsEllipsis',
      'BreadcrumbsItem',
      'BreadcrumbsSeparator',
    ] as const) {
      expect(Reflect.get(LabIndex, name)).toBe(Reflect.get(DsIndex, name));
    }
    expect(LabIndex.Breadcrumbs).not.toBe(DsIndex.Breadcrumbs);
    expect(LabIndex.BreadcrumbsScopeSwitcher).not.toBe(DsIndex.BreadcrumbsScopeSwitcher);
  });
});

describe('Look parity with components/Breadcrumbs stories', () => {
  const names = [
    'Basic',
    'SingleItem',
    'WithIcons',
    'WithInteractiveItems',
    'IconsOnly',
    'WithTruncation',
    'Folded',
    'LongBreadcrumbs',
  ] as const;
  it.each(names)('%s', async name => {
    const Story = storyComponent(DsStories, name);
    // The ellipsis carries no data-slot; Ark names it `tooltip-trigger` in WithTruncation, the lab
    // Tooltip keeps the child's (none). It is the same DS file on both sides.
    expect(
      await lookParity(labStory(Reflect.get(Stories, name)), <Story />, {
        ignoreSlots: ['tooltip-trigger'],
      }),
    ).toBe('');
  });

  it('ScopeSwitcher: the lab trigger looks as the DS one', async () => {
    // The DS half of the story, as it renders it (no DS story shows the switcher).
    const ds = (
      <div className='flex min-h-[400px] w-full items-center justify-center p-8'>
        <DsIndex.Breadcrumbs data-testid='trail'>
          <DsIndex.BreadcrumbsItem href='#home'>Home</DsIndex.BreadcrumbsItem>
          <DsIndex.BreadcrumbsScopeSwitcher value='eu' items={SCOPES} onSelect={noop}>
            EU Cloud
          </DsIndex.BreadcrumbsScopeSwitcher>
          <DsIndex.BreadcrumbsItem href='#current'>Nodes</DsIndex.BreadcrumbsItem>
        </DsIndex.Breadcrumbs>
      </div>
    );
    expect(await lookParity(labStory(Stories.ScopeSwitcher), ds)).toBe('');
  });
});

describe('BreadcrumbsScopeSwitcher (lab DropdownMenu)', () => {
  it('cascades its test id, keeps its data-slot and is marked current when last', () => {
    render(
      <Breadcrumbs data-testid='trail'>
        <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
        <BreadcrumbsScopeSwitcher value='a' items={[]} onSelect={noop}>
          Scope
        </BreadcrumbsScopeSwitcher>
      </Breadcrumbs>,
    );
    const trigger = screen.getByTestId('trail--scope-switcher');
    expect(trigger).toHaveAttribute('data-slot', 'breadcrumbs-scope-switcher');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveClass('font-medium', 'text-text-primary');
  });

  it('opens by click, marks the current scope and calls onSelect with the item', async () => {
    const picked: string[] = [];
    const handleSelect = (item: { id: string }) => {
      picked.push(item.id);
    };
    render(
      <Breadcrumbs data-testid='trail'>
        <BreadcrumbsItem href='#home'>Home</BreadcrumbsItem>
        <BreadcrumbsScopeSwitcher value='eu' items={SCOPES} onSelect={handleSelect}>
          EU Cloud
        </BreadcrumbsScopeSwitcher>
        <BreadcrumbsItem href='#current'>Nodes</BreadcrumbsItem>
      </Breadcrumbs>,
    );
    const trigger = screen.getByTestId('trail--scope-switcher');
    expect(trigger).toHaveClass('font-normal', 'text-text-secondary');

    await userEvent.click(trigger);
    const menu = screen.getByRole('menu');
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map(item => item.textContent)).toEqual([
      'EU Cloudeu1.api.wallarm.com',
      'US Cloudus1.api.wallarm.com',
      'On-premise',
    ]);
    // The check mark (in a shortcut slot) only on the current scope.
    expect(items.map(item => item.querySelector('svg') !== null)).toEqual([true, false, false]);

    await userEvent.click(within(menu).getByText('US Cloud'));
    expect(picked).toEqual(['us']);
    await flush();
    expect(screen.queryByRole('menu')).toBe(null);
  });

  it('opens by keyboard and returns focus to the trigger on Escape', async () => {
    renderStory(Stories.ScopeSwitcher);
    const trigger = screen.getByTestId('trail--scope-switcher');
    act(() => trigger.focus());
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await flush();
    expect(screen.queryByRole('menu')).toBe(null);
    expect(trigger).toHaveFocus();
  });

  it('forwards the ref to the trigger button', () => {
    let node: HTMLButtonElement | null = null;
    const ref = (el: HTMLButtonElement | null) => {
      node = el;
    };
    render(
      <Breadcrumbs data-testid='trail'>
        <BreadcrumbsScopeSwitcher ref={ref} value='a' items={[]} onSelect={noop}>
          Scope
        </BreadcrumbsScopeSwitcher>
      </Breadcrumbs>,
    );
    expect(node).toBe(screen.getByTestId('trail--scope-switcher'));
  });
});
