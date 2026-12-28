// The scenarios of components/TreeView/TreeView.e2e.ts on the lab stories, under the same titles
// (R364).
import { describe, expect, it } from '@rstest/core';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { defined, ofType } from '../../testing/dom';
import { renderStory } from '../../testing/labStory';
import * as Stories from './TreeView.stories';

const row = (text: string) =>
  ofType(screen.getByText(text).closest('[role=treeitem]'), HTMLElement, `row ${text}`);
const group = (text: string) =>
  defined(within(row(text)).getAllByTestId('tree-view--group')[0], `group of ${text}`);
// A collapsed branch is hidden by CSS, which jsdom doesn't load.
const expectGroup = (text: string, state: 'open' | 'closed') =>
  expect(group(text)).toHaveAttribute('data-state', state);
const search = (text: string) => userEvent.type(screen.getByPlaceholderText('Search'), text);

describe('Interactions', () => {
  it('Should expand a collapsed branch when its toggle is clicked', async () => {
    renderStory(Stories.Basic);
    expectGroup('Utils', 'closed');
    await userEvent.click(within(row('Utils')).getByTestId('tree-view--toggle'));
    expectGroup('Utils', 'open');
  });

  it('Should select a row when it is clicked', async () => {
    renderStory(Stories.Selectable);
    expect(row('Input.tsx')).toHaveAttribute('aria-selected', 'false');
    await userEvent.click(screen.getByText('Input.tsx'));
    expect(row('Input.tsx')).toHaveAttribute('aria-selected', 'true');
  });

  it('Should collapse every branch when collapse-all is clicked', async () => {
    renderStory(Stories.WithHeaderAndSearch);
    expectGroup('src', 'open');
    await userEvent.click(screen.getByRole('button', { name: 'Collapse all' }));
    expectGroup('src', 'closed');
  });

  it('Should expand every branch when expand-all is clicked', async () => {
    const user = userEvent.setup();
    renderStory(Stories.WithHeaderAndSearch);
    await user.click(screen.getByRole('button', { name: 'Collapse all' }));
    expectGroup('src', 'closed');
    await user.click(screen.getByRole('button', { name: 'Expand all' }));
    expectGroup('src', 'open');
  });

  it('Should not select a disabled row when it is clicked', async () => {
    renderStory(Stories.Disabled);
    const disabled = row('Input.tsx (disabled)');
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    await userEvent.setup({ pointerEventsCheck: 0 }).click(disabled);
    expect(disabled).not.toHaveAttribute('aria-selected', 'true');
  });

  it('Should toggle a checkbox when it is clicked', async () => {
    renderStory(Stories.WithCheckboxes);
    const checkbox = defined(screen.getAllByRole('checkbox')[0], 'the first checkbox');
    expect(checkbox).not.toBeChecked();
    await userEvent.click(checkbox);
    expect(checkbox).toBeChecked();
  });

  it('Should filter items when typing in the search box', async () => {
    renderStory(Stories.WithHeaderAndSearch);
    expect(screen.getByText('cn.ts')).toBeInTheDocument();
    await search('Button');
    expect(screen.getByText('Button.tsx')).toBeVisible();
    expect(screen.queryByText('cn.ts')).toBeNull();
  });

  it('Should show the empty state when search has no matches', async () => {
    renderStory(Stories.WithHeaderAndSearch);
    await search('zzzzzz');
    expect(screen.queryAllByRole('treeitem')).toHaveLength(0);
    expect(screen.getByText('No results')).toBeVisible();
  });
});

describe('Accessibility', () => {
  it('Should expose tree and treeitem roles', () => {
    renderStory(Stories.Basic);
    expect(screen.getAllByRole('tree')).toHaveLength(1);
    expect(screen.getAllByRole('treeitem')[0]).toBeVisible();
  });

  it('Should expand a branch via ArrowRight key', async () => {
    renderStory(Stories.Basic);
    expectGroup('Utils', 'closed');
    act(() => row('Utils').focus());
    await userEvent.keyboard('{ArrowRight}');
    expectGroup('Utils', 'open');
  });

  it('Should select a row via Enter key', async () => {
    renderStory(Stories.Selectable);
    act(() => row('Input.tsx').focus());
    await userEvent.keyboard('{Enter}');
    expect(row('Input.tsx')).toHaveAttribute('aria-selected', 'true');
  });
});
