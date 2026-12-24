// The lab Flex is the DS file re-exported; these pin that (same index, same markup) and the look.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Flex';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { Flex } from './index';

describe('Flex', () => {
  it('forwards test id, analytics attributes and the flex classes to the div', () => {
    render(
      <Flex data-testid='flex' data-analytics-id='row' direction='column' gap={8} fullWidth>
        A
      </Flex>,
    );
    const flex = screen.getByTestId('flex');
    expect(flex.tagName).toBe('DIV');
    expect(flex).toHaveAttribute('data-analytics-id', 'row');
    expect(flex).toHaveClass('flex', 'flex-col', 'gap-8', 'w-full', 'items-stretch');
  });

  it('asChild renders the child element', () => {
    render(
      <Flex asChild inline data-testid='flex'>
        <section>A</section>
      </Flex>,
    );
    expect(screen.getByTestId('flex').tagName).toBe('SECTION');
    expect(screen.getByTestId('flex')).toHaveClass('inline-flex');
  });
});

describe('look parity with components/Flex', () => {
  const cases = [
    {},
    { direction: 'column', align: 'center', justify: 'between', gap: 4 },
    { inline: true, wrap: 'wrap', grow: true, shrink: false, basis: '1/2', fullWidth: true },
  ] as const;

  it.each(cases)('%o', async props => {
    // The DS root has no data-slot of its own; lookParity pairs elements by it.
    expect(
      await lookParity(
        <Flex data-slot='flex' {...props}>
          A
        </Flex>,
        <DsIndex.Flex data-slot='flex' {...props}>
          A
        </DsIndex.Flex>,
      ),
    ).toBe('');
  });
});

describe('Public API', () => {
  it('exports what the DS index exports, the same component', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Flex).toBe(DsIndex.Flex);
  });
});
