import type { FC } from 'react';
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as DsStories from '../../../components/OverflowList/OverflowList.stories';
import { Tag } from '../../../components/Tag';
import { fakeResize } from '../../testing/fakeResize';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import {
  OverflowList,
  OverflowListMore,
  OverflowListMoreContent,
  OverflowListMoreCount,
  OverflowListMoreHeader,
  OverflowListMoreItems,
  OverflowListMoreTrigger,
} from './index';
import * as LabStories from './OverflowList.stories';

const items = ['a', 'b', 'c', 'd'];
const itemRenderer = (item: string) => <Tag key={item}>{item}</Tag>;

// Each item and the chip 50px wide; the row `row` wide.
let resize: ReturnType<typeof fakeResize>;
const layout = (row: number) =>
  resize.layout(el => (el.getAttribute('data-slot') === 'overflow-list' ? row : 50));

beforeEach(() => {
  resize = fakeResize();
});
afterEach(() => {
  resize.restore();
});

describe('OverflowList', () => {
  it('shows what fits and folds the rest into "+N more"', async () => {
    render(<OverflowList data-testid='tags' items={items} itemRenderer={itemRenderer} />);
    await layout(160);
    const row = screen.getByTestId('tags');
    expect(row).toHaveTextContent('ab+2 more');
    await layout(400);
    expect(row).toHaveTextContent('abcd');
    expect(screen.queryByTestId('tags--more--trigger')).toBe(null);
  });

  it('minVisibleItems keeps items however narrow it gets; onOverflow hears the hidden set once', async () => {
    const onOverflow = rs.fn();
    render(
      <OverflowList
        data-testid='tags'
        items={items}
        itemRenderer={itemRenderer}
        minVisibleItems={3}
        onOverflow={onOverflow}
      />,
    );
    await layout(10);
    expect(screen.getByTestId('tags')).toHaveTextContent('abc+1 more');
    await layout(20);
    expect(onOverflow).toHaveBeenCalledTimes(1);
    expect(onOverflow).toHaveBeenCalledWith(['d']);
  });

  it('measures from the end and preserves source indices when the start folds', async () => {
    const onOverflow = rs.fn();
    render(
      <OverflowList
        data-testid='tags'
        collapseFrom='start'
        items={items}
        itemRenderer={(item, index) => (
          <Tag key={item}>
            {item}
            {index}
          </Tag>
        )}
        onOverflow={onOverflow}
      />,
    );
    const row = screen.getByTestId('tags');
    await resize.layout(el => (el === row ? 160 : el.textContent === 'a0' ? 120 : 50));
    expect(row).toHaveTextContent('+2 morec2d3');
    expect(onOverflow).toHaveBeenLastCalledWith(['a', 'b']);
    await userEvent.click(screen.getByTestId('tags--more--trigger'));
    const listed = screen.getAllByTestId('tags--more--items--item');
    expect(listed.map(el => el.getAttribute('data-state'))).toEqual([
      'hidden',
      'hidden',
      'visible',
      'visible',
    ]);
  });

  it('opens a popover with every item, the row ones faded', async () => {
    const user = userEvent.setup();
    render(<OverflowList data-testid='tags' items={items} itemRenderer={itemRenderer} />);
    await layout(160);
    await user.click(screen.getByRole('button', { name: '+2 more' }));
    const listed = screen.getAllByTestId('tags--more--items--item');
    expect(listed.map(el => el.getAttribute('data-state'))).toEqual([
      'visible',
      'visible',
      'hidden',
      'hidden',
    ]);
    expect(listed[0]?.className).toContain('opacity-60');
    expect(listed[2]?.className).not.toContain('opacity-60');
  });

  it('composes the header and counts from parts, and show="hidden" lists only folded items', async () => {
    const user = userEvent.setup();
    render(
      <OverflowList
        data-testid='tags'
        items={items}
        itemRenderer={itemRenderer}
        overflowRenderer={() => (
          <OverflowListMore>
            <OverflowListMoreTrigger>
              +<OverflowListMoreCount />
            </OverflowListMoreTrigger>
            <OverflowListMoreContent>
              <OverflowListMoreHeader>
                <OverflowListMoreCount of='total' /> tags
              </OverflowListMoreHeader>
              <OverflowListMoreItems show='hidden' />
            </OverflowListMoreContent>
          </OverflowListMore>
        )}
      />,
    );
    await layout(160);
    await user.click(screen.getByRole('button', { name: '+2' }));
    expect(screen.getByTestId('tags--more--header')).toHaveTextContent('4 tags');
    expect(screen.getAllByTestId('tags--more--items--item')).toHaveLength(2);
  });

  it('forwards data-analytics-id to the row and the chip', async () => {
    render(
      <OverflowList
        data-testid='tags'
        data-analytics-id='TAGS'
        items={items}
        itemRenderer={itemRenderer}
        overflowRenderer={() => (
          <OverflowListMore>
            <OverflowListMoreTrigger data-analytics-id='MORE_TAGS' />
            <OverflowListMoreContent />
          </OverflowListMore>
        )}
      />,
    );
    await layout(160);
    expect(screen.getByTestId('tags')).toHaveAttribute('data-analytics-id', 'TAGS');
    expect(screen.getByTestId('tags--more--trigger')).toHaveAttribute(
      'data-analytics-id',
      'MORE_TAGS',
    );
  });
});

describe('Look parity with components/OverflowList', () => {
  it.each(['Collapsed', 'CollapseFromStart', 'MinVisibleItems'] as const)(
    '%s looks the same',
    async name => {
      resize.restore();
      const Ds = (DsStories as unknown as Record<string, FC>)[name] as FC;
      expect(await lookParity(labStory(LabStories[name]), <Ds />)).toBe('');
    },
  );

  it('WithHeader: open, it looks the same', async () => {
    resize.restore();
    const prepare = async () => {
      await userEvent.click(screen.getByTestId('attacks--more--trigger'));
      await screen.findByTestId('attacks--more--header');
    };
    const Ds = DsStories.WithHeader as unknown as FC;
    expect(
      await lookParity(labStory(LabStories.WithHeader), <Ds />, {
        prepare,
        ignoreSlots: ['popover-trigger', 'tooltip-trigger'],
      }),
    ).toBe('');
  });
});
