// The lab Skeleton (the DS one, re-exported). DS Skeleton has a recipe test only (classes.test.ts,
// which stays with the DS recipe), so this checks the twin against the DS: the same look per
// variant, the analytics contract on the root, the stories and the same public API.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Skeleton';
import { renderStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import { Skeleton, type SkeletonProps } from './index';
import * as Stories from './Skeleton.stories';

const cases: SkeletonProps[] = [
  { width: '200px', height: '20px' },
  { width: '100%', height: '20px', transparent: false },
  ...(['none', 'full', 2, 4, 6, 8, 10, 12, 16, 24, 32] as const).map(rounded => ({
    width: '20px' as const,
    height: '20px' as const,
    rounded,
  })),
  { children: <span>content</span> },
  { children: <span>content</span>, transparent: false, rounded: 12 },
  { children: <span>content</span>, loading: false },
];

describe('look parity with components/Skeleton', () => {
  it.each(cases)('%o', async props => {
    expect(await lookParity(<Skeleton {...props} />, <DsIndex.Skeleton {...props} />)).toBe('');
  });
});

describe('Skeleton', () => {
  it('forwards consumer attributes and the ref to the root', () => {
    let node: HTMLElement | null = null;
    const ref = (el: HTMLDivElement | null) => {
      node = el;
    };
    render(
      <Skeleton
        ref={ref}
        id='s'
        width='200px'
        height='20px'
        data-testid='skeleton'
        data-analytics-id='loading-row'
        data-analytics-props='{"a":1}'
      />,
    );
    const skeleton = screen.getByTestId('skeleton');
    expect(skeleton).toHaveAttribute('id', 's');
    expect(skeleton).toHaveAttribute('data-analytics-id', 'loading-row');
    expect(skeleton).toHaveAttribute('data-analytics-props', '{"a":1}');
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    expect(node).toBe(skeleton);
  });

  it('sizes a standalone box through the size variables', () => {
    renderStory(Stories.Basic);
    const skeleton = screen.getByTestId('skeleton');
    expect(skeleton.style.getPropertyValue('--skeleton-width')).toBe('200px');
    expect(skeleton.style.getPropertyValue('--skeleton-height')).toBe('20px');
    expect(skeleton).toHaveClass('w-(--skeleton-width)', 'h-(--skeleton-height)', 'rounded-6');
  });

  it('Shapes sets the round and the sizes', () => {
    renderStory(Stories.Shapes);
    expect(screen.getByTestId('skeleton-title').style.getPropertyValue('--skeleton-width')).toBe(
      '256px',
    );
    expect(screen.getByTestId('skeleton-circle')).toHaveClass('rounded-full');
  });

  it('Wrap hides the wrapped content and takes its box', () => {
    renderStory(Stories.Wrap);
    const heading = screen.getByTestId('skeleton-heading');
    expect(heading).toHaveClass('text-transparent', '*:invisible', 'pointer-events-none');
    expect(heading).not.toHaveClass('w-(--skeleton-width)');
    expect(screen.getByTestId('skeleton-tabs')).toHaveClass('rounded-12');
  });

  it('renders the children alone when not loading', () => {
    render(
      <Skeleton loading={false} data-testid='skeleton'>
        <span data-testid='content'>content</span>
      </Skeleton>,
    );
    expect(screen.queryByTestId('skeleton')).toBeNull();
    expect(screen.getByTestId('content')).toBeVisible();
  });
});

describe('Public API', () => {
  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Skeleton).toBe(DsIndex.Skeleton);
    const same: Equals<SkeletonProps, DsIndex.SkeletonProps> = true;
    expect(same).toBe(true);
  });
});
