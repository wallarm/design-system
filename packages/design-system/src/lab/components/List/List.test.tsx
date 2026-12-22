// The lab List against the DS: each lab story's lab half has the look of its DS story (slots,
// classes, element), the DS exports are the twin's, and consumer attributes land on the real nodes.

import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import * as DsIndex from '../../../components/List';
import * as DsStories from '../../../components/List/List.stories';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { List, ListIcon, ListItem } from './index';
import * as LabStories from './List.stories';

type Story = Exclude<keyof typeof DsStories, 'default'>;
const Ds = DsStories as unknown as Record<Story, FC>;
const Lab = LabStories as unknown as Record<Story, FC>;
const NAMES = Object.keys(Ds).filter(name => name !== 'default') as Story[];

/** The lab half of a lab story, captions and the test-only data-testid cut, as HTML. */
const labHalf = (story: Story): string => {
  const LabStory = Lab[story];
  const { container, unmount } = render(<LabStory />);
  const html = container.querySelector('[data-testid="lab"]')?.innerHTML ?? '';
  unmount();
  return html.replace(/^<p[^>]*>Lab<\/p>/, '').replaceAll(/ data-testid="lab-list[^"]*"/g, '');
};

/** A DS story, as HTML. */
const dsStory = (story: Story): string => {
  const DsStory = Ds[story];
  const { container, unmount } = render(<DsStory />);
  const html = container.innerHTML;
  unmount();
  return html;
};

describe('List twin', () => {
  it('exports what the DS List index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
  });

  it('has a lab story for every DS story', () => {
    expect(
      Object.keys(Lab)
        .filter(name => name !== 'default')
        .sort(),
    ).toEqual([...NAMES].sort());
  });

  it.each(NAMES)('%s: the lab half renders the DS story markup', story => {
    expect(labHalf(story)).toBe(dsStory(story));
  });

  it.each([
    { variant: 'unordered', marker: 'none', spacing: 4 },
    { variant: 'ordered', marker: 'decimal', spacing: 0 },
    { variant: 'unordered', marker: 'disc', spacing: 24 },
  ] as const)('$variant / $marker / $spacing has the DS look', async props => {
    const tree = (Root: typeof List, Item: typeof ListItem, Icon: typeof ListIcon) => (
      <Root {...props}>
        <Item>
          <Icon>*</Icon>
          One
        </Item>
        <Item>Two</Item>
      </Root>
    );
    expect(
      await lookParity(
        tree(List, ListItem, ListIcon),
        tree(DsIndex.List, DsIndex.ListItem, DsIndex.ListIcon),
      ),
    ).toBe('');
  });

  it('forwards consumer attributes to the list, item and icon', () => {
    render(
      <List data-testid='lst' data-analytics-id='LIST' id='l1'>
        <ListItem data-analytics-id='ITEM' data-analytics-props='{"a":1}'>
          <ListIcon data-analytics-id='ICON'>*</ListIcon>
          One
        </ListItem>
      </List>,
    );
    expect(screen.getByTestId('lst')).toHaveAttribute('data-analytics-id', 'LIST');
    expect(screen.getByTestId('lst')).toHaveAttribute('id', 'l1');
    expect(screen.getByTestId('lst--item')).toHaveAttribute('data-analytics-id', 'ITEM');
    expect(screen.getByTestId('lst--item')).toHaveAttribute('data-analytics-props', '{"a":1}');
    expect(screen.getByTestId('lst--item--icon')).toHaveAttribute('data-analytics-id', 'ICON');
  });
});
