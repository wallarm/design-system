// Lab-only checks: Stack has no DS unit tests to copy, and its DS e2e spec is screenshots only (no
// scenarios). The twin re-exports the DS files; these pin that each lab story draws the DS story's
// markup and that consumer attributes land on the root.

import type { FC } from 'react';
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import * as DsIndex from '../../../components/Stack';
import * as DsStories from '../../../components/Stack/Stack.stories';
import { labStory } from '../../testing/labStory';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { HStack, Stack, VStack } from './index';
import * as LabStories from './Stack.stories';

const names = Object.keys(DsStories).filter(
  name => name !== 'default',
) as (keyof typeof LabStories & keyof typeof DsStories)[];

/** The lab story's own content: the element after its "Lab" label. */
const labMarkup = (name: (typeof names)[number]) => {
  const { container, unmount } = render(labStory(LabStories[name]));
  const html = container.querySelector('[data-testid="lab"] > p + *')?.outerHTML;
  unmount();
  return html;
};
const dsMarkup = (name: (typeof names)[number]) => {
  const Ds = DsStories[name] as FC;
  const { container, unmount } = render(<Ds />);
  const html = container.firstElementChild?.outerHTML;
  unmount();
  return html;
};

describe('Stack (lab)', () => {
  it('re-exports the DS components', () => {
    expect(LabIndex.Stack).toBe(DsIndex.Stack);
    expect(LabIndex.HStack).toBe(DsIndex.HStack);
    expect(LabIndex.VStack).toBe(DsIndex.VStack);
  });

  it('has every DS story', () => {
    expect(Object.keys(LabStories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it.each(names)('%s draws the DS story markup', name => {
    const lab = labMarkup(name);
    expect(lab).toContain('class="flex');
    expect(lab).toBe(dsMarkup(name));
  });

  it.each([
    ['Stack', {}],
    ['Stack row, wrap, gap 16', { direction: 'row', wrap: 'wrap', gap: 16 }],
    ['Stack inline, justify between', { inline: true, justify: 'between' }],
    [
      'Stack fullWidth, flexGrow, no shrink',
      { fullWidth: true, flexGrow: true, flexShrink: false },
    ],
  ] as const)('%s looks the same as the DS', async (_, props) => {
    expect(
      await lookParity(
        <Stack data-slot='stack' {...props}>
          <span />
        </Stack>,
        <DsIndex.Stack data-slot='stack' {...props}>
          <span />
        </DsIndex.Stack>,
      ),
    ).toBe('');
  });

  it('HStack and VStack look the same as the DS', async () => {
    expect(
      await lookParity(
        <VStack data-slot='v'>
          <HStack data-slot='h' gap={8}>
            <span />
          </HStack>
        </VStack>,
        <DsIndex.VStack data-slot='v'>
          <DsIndex.HStack data-slot='h' gap={8}>
            <span />
          </DsIndex.HStack>
        </DsIndex.VStack>,
      ),
    ).toBe('');
  });

  it('keeps the consumer test id, analytics attributes and ref on the root', () => {
    let node: HTMLDivElement | null = null;
    const setNode = (el: HTMLDivElement | null) => {
      node = el;
    };
    render(
      <HStack ref={setNode} data-testid='row' data-analytics-id='toolbar-row' id='row-1'>
        <span />
      </HStack>,
    );
    const root = screen.getByTestId('row');
    expect(root).toHaveAttribute('data-analytics-id', 'toolbar-row');
    expect(root).toHaveAttribute('id', 'row-1');
    expect(root).toHaveClass('flex', 'flex-row', 'items-center', 'gap-4');
    expect(node).toBe(root);
  });

  it('drops a bare string child, as the DS does', () => {
    render(
      <VStack data-testid='col'>
        text
        <span>kept</span>
      </VStack>,
    );
    expect(screen.getByTestId('col')).toHaveTextContent(/^kept$/);
  });
});
