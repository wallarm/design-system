// Lab-only checks; the DS tests run unchanged on the twin as `TableOfContents*.ds.test.tsx`. The
// item is the DS file re-exported; the root is on the lab Button and the Minimized popover on the
// behaviors popover.
import { describe, expect, it } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/TableOfContents';
import * as DsStories from '../../../components/TableOfContents/TableOfContents.stories';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import * as LabIndex from './index';
import { TableOfContents, TableOfContentsItem, type TableOfContentsProps } from './index';
import * as Stories from './TableOfContents.stories';

// The toggle is the lab Button: the kernel names it `button` (DS `table-of-contents-toggle`), and
// its `aria-disabled:` / `data-disabled:` tokens are lab-only (no DS class reads them).
const base = {
  aliases: { 'table-of-contents-toggle': 'button' },
  ignoreAttrs: { button: ['data-disabled', 'aria-disabled'] },
  labOnlyClasses: {
    button: (el: Element) =>
      [...el.classList].filter(token => /^(aria|data)-disabled:/.test(token)).join(' '),
  },
};

// The behaviors layer attaches and the popover flushes a frame after the tap.
const frame = () => act(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
const tapDashes = async () => {
  const dashes = screen.getByTestId('toc--dashes');
  fireEvent.pointerDown(dashes, { pointerType: 'touch' });
  fireEvent.click(dashes);
  await frame();
  await frame();
};

describe('Public API', () => {
  it('exports what the DS index exports; the item is the DS component', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.TableOfContentsItem).toBe(DsIndex.TableOfContentsItem);
    expect(LabIndex.TableOfContents).not.toBe(DsIndex.TableOfContents);
  });

  it('keeps the DS props and view type', () => {
    type Pins = [
      Equals<TableOfContentsProps, DsIndex.TableOfContentsProps>,
      Equals<LabIndex.TableOfContentsView, DsIndex.TableOfContentsView>,
    ];
    const pins: Pins = [true, true];
    expect(pins).toEqual([true, true]);
  });

  it('has a lab story for every DS story', () => {
    expect(Object.keys(Stories).sort()).toEqual(Object.keys(DsStories).sort());
  });
});

describe('Look parity with components/TableOfContents stories', () => {
  const names = [
    'Basic',
    'Numbered',
    'Levels',
    'Minimized',
    'LongLabels',
    'LongList',
    'WithScrollSpy',
    'WithSegmentedTabs',
  ] as const;

  it.each(names)('%s', async name => {
    // A DS story has no lab half, so `labStory` renders it whole, its state kept as a hook's.
    expect(
      await lookParity(
        labStory(Reflect.get(Stories, name)),
        labStory(Reflect.get(DsStories, name)),
        base,
      ),
    ).toBe('');
  });

  it('Minimized, popover open', async () => {
    // The kernel names the content `popover-content`; the DS passes its own slot to Ark's.
    expect(
      await lookParity(labStory(Stories.Minimized), labStory(DsStories.Minimized), {
        ...base,
        prepare: tapDashes,
        aliases: { ...base.aliases, 'table-of-contents-popover': 'popover-content' },
      }),
    ).toBe('');
  });
});

describe('Minimized popover (behaviors popover)', () => {
  const renderMinimized = () =>
    render(
      <TableOfContents data-testid='toc' defaultView='minimized' value='b'>
        <TableOfContentsItem value='a'>A</TableOfContentsItem>
        <TableOfContentsItem value='b'>B</TableOfContentsItem>
      </TableOfContents>,
    );

  it('is a dialog named by the title, and leaves focus where it was on open', async () => {
    renderMinimized();
    const toggle = screen.getByTestId('toc--toggle');
    act(() => toggle.focus());
    await tapDashes();
    expect(screen.getByRole('dialog', { name: 'On this page' })).toBe(
      screen.getByTestId('toc--popover'),
    );
    expect(toggle).toHaveFocus();
  });

  it('gives focus nowhere on close', async () => {
    renderMinimized();
    await tapDashes();
    const row = screen.getByRole('link', { name: 'A' });
    act(() => row.focus());
    fireEvent.keyDown(row, { key: 'Escape' });
    await frame();
    await frame();
    expect(screen.queryByTestId('toc--popover')).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });
});
