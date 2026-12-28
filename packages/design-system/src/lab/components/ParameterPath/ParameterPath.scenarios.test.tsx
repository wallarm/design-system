// The scenarios of components/ParameterPath/ParameterPath.e2e.ts on the lab stories, under the
// same titles (R364). Widths come from a stand-in ResizeObserver (`fakeResize`): every part 60px.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, screen, within } from '@testing-library/react';

import { query } from '../../testing/dom';
import { fakeResize } from '../../testing/fakeResize';
import { renderStory } from '../../testing/labStory';
import * as Stories from './ParameterPath.stories';

let resize: ReturnType<typeof fakeResize>;
const layout = (row: number) =>
  resize.layout(el =>
    el.getAttribute('data-slot') === 'parameter-path' ? row : el.children.length * 60,
  );
const path = () => screen.getByTestId('parameter-path');
const visibleRow = () => query(path(), '[data-row="visible"]', HTMLElement);
const hover = async () => {
  fireEvent.pointerMove(path(), { pointerType: 'mouse' });
  await act(() => new Promise(resolve => setTimeout(resolve, 500)));
};

beforeEach(() => {
  resize = fakeResize();
});
afterEach(() => {
  resize.restore();
});

describe('Interactions', () => {
  it('Should show full path tooltip when truncated', async () => {
    renderStory(Stories.DeepNestedTruncated);
    await layout(280);
    await hover();
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('multipart');
    expect(tooltip).toHaveTextContent('get');
  });

  it('Should not show tooltip when path fits the container', async () => {
    renderStory(Stories.FullPath);
    await layout(1000);
    await hover();
    expect(screen.queryByRole('tooltip')).toBe(null);
  });

  it('Should expand a collapsed path on click and collapse it back', async () => {
    renderStory(Stories.ExpandableTruncated);
    await layout(600);
    const ellipsis = () => screen.queryByTestId('parameter-path--ellipsis');
    expect(ellipsis()).toBeVisible();
    expect(path()).toHaveAttribute('aria-expanded', 'false');
    expect(within(visibleRow()).queryByText('json_doc')).toBe(null);
    fireEvent.click(path());
    expect(path()).toHaveAttribute('aria-expanded', 'true');
    expect(ellipsis()).toBe(null);
    expect(within(visibleRow()).getByText('json_doc')).toBeVisible();
    expect(within(visibleRow()).getByText('qwerty_doc')).toBeVisible();
    fireEvent.click(path());
    expect(path()).toHaveAttribute('aria-expanded', 'false');
    expect(ellipsis()).toBeVisible();
    expect(within(visibleRow()).queryByText('json_doc')).toBe(null);
  });

  it('Should render the full path inline without truncation in a wide container', async () => {
    renderStory(Stories.ExpandableFitsInline);
    await layout(1200);
    expect(screen.queryByTestId('parameter-path--ellipsis')).toBe(null);
    expect(within(visibleRow()).getByText('json_doc')).toBeVisible();
    expect(path()).not.toHaveAttribute('aria-expanded');
    fireEvent.click(path());
    expect(path()).not.toHaveAttribute('aria-expanded');
  });

  it('Should copy filter-format text on Cmd+C', () => {
    renderStory(Stories.FullPath);
    const setData = rs.fn();
    fireEvent.copy(path(), { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith(
      'text/plain',
      'method = "POST" AND parameter = "JSON.nginx_config" AND encoding = "BASE64"',
    );
  });
});
