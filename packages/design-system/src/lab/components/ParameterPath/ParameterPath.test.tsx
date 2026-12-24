import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, within } from '@testing-library/react';

import * as DsStories from '../../../components/ParameterPath/ParameterPath.stories';
import { query } from '../../testing/dom';
import { fakeResize } from '../../testing/fakeResize';
import { labStory, storyComponent } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import { ParameterPath } from './index';
import * as LabStories from './ParameterPath.stories';

let resize: ReturnType<typeof fakeResize>;
// The root `row` wide; the method, each segment, the chevrons and the "…" 40px each.
const layout = (row: number) =>
  resize.layout(el =>
    el.getAttribute('data-slot') === 'parameter-path' ? row : el.children.length * 40,
  );
const visibleRow = () => query(screen.getByTestId('pp'), '[data-row="visible"]', HTMLElement);
const SEGMENTS = ['a', 'b', 'c', 'd', 'e'];

beforeEach(() => {
  resize = fakeResize();
});
afterEach(() => {
  resize.restore();
});

describe('ParameterPath', () => {
  it('folds the middle to first … last when it does not fit, and keeps the whole path when it does', async () => {
    render(<ParameterPath data-testid='pp' method='GET' segments={SEGMENTS} />);
    // Method 40, then five segments with chevrons (80 each): 440 in all.
    await layout(500);
    expect(screen.getByTestId('pp')).not.toHaveAttribute('data-truncated');
    expect(within(visibleRow()).getByText('c')).toBeInTheDocument();
    await layout(300);
    expect(screen.getByTestId('pp')).toHaveAttribute('data-truncated', 'true');
    expect(visibleRow()).toHaveTextContent('GETae');
    expect(screen.getByTestId('pp--ellipsis')).toBeInTheDocument();
  });

  it('never folds two segments', async () => {
    render(<ParameterPath data-testid='pp' method='GET' segments={['a', 'b']} />);
    await layout(10);
    expect(screen.getByTestId('pp')).not.toHaveAttribute('data-truncated');
  });

  it('expandable: a folded path is a button that opens and folds on click and Enter', async () => {
    const onExpandedChange = rs.fn();
    render(
      <ParameterPath
        data-testid='pp'
        segments={SEGMENTS}
        expandable
        onExpandedChange={onExpandedChange}
      />,
    );
    await layout(200);
    const path = screen.getByRole('button');
    expect(path).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(path);
    expect(path).toHaveAttribute('aria-expanded', 'true');
    expect(within(visibleRow()).getByText('c')).toBeInTheDocument();
    fireEvent.keyDown(path, { key: 'Enter' });
    expect(path).toHaveAttribute('aria-expanded', 'false');
    expect(onExpandedChange.mock.calls).toEqual([[true], [false]]);
  });

  it('copies a filter query, not the text on screen', () => {
    render(
      <ParameterPath data-testid='pp' method='POST' segments={['JSON', 'x']} encoding='BASE64' />,
    );
    const setData = rs.fn();
    fireEvent.copy(screen.getByTestId('pp'), { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith(
      'text/plain',
      'method = "POST" AND parameter = "JSON.x" AND encoding = "BASE64"',
    );
  });

  it('forwards data-analytics-id to the root', () => {
    render(<ParameterPath data-testid='pp' data-analytics-id='PATH' segments={['a', 'b']} />);
    expect(screen.getByTestId('pp')).toHaveAttribute('data-analytics-id', 'PATH');
  });
});

describe('Look parity with components/ParameterPath', () => {
  it.each(['FullPath', 'NoMethod', 'ExpandableFitsInline'] as const)(
    '%s looks the same',
    async name => {
      resize.restore();
      const Ds = storyComponent(DsStories, name);
      expect(
        await lookParity(labStory(Reflect.get(LabStories, name)), <Ds />, {
          ignoreSlots: ['tooltip-trigger'],
        }),
      ).toBe('');
    },
  );
});
