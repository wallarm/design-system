// The lab Heading re-exports the DS one: these pin that it stays so (same exports, same look for
// every size, weight and element) and that consumer attributes land on the rendered element.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Heading';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { Heading } from './index';

describe('Public API', () => {
  it('exports what the DS index exports, the same component', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Heading).toBe(DsIndex.Heading);
  });
});

describe('Heading', () => {
  it('renders an h1 by default, the element `as` names, or the child with asChild', () => {
    render(
      <>
        <Heading data-testid='default'>A</Heading>
        <Heading as='h3' data-testid='h3'>
          B
        </Heading>
        <Heading asChild size='4xl'>
          <h2 data-testid='child'>C</h2>
        </Heading>
      </>,
    );
    expect(screen.getByTestId('default').tagName).toBe('H1');
    expect(screen.getByTestId('h3').tagName).toBe('H3');
    expect(screen.getByTestId('child').tagName).toBe('H2');
    expect(screen.getByTestId('child')).toHaveClass('text-4xl');
  });

  it('forwards consumer attributes to the rendered element', () => {
    render(
      <Heading id='title' data-analytics-id='page-title' data-testid='heading'>
        Title
      </Heading>,
    );
    const heading = screen.getByTestId('heading');
    expect(heading).toHaveAttribute('id', 'title');
    expect(heading).toHaveAttribute('data-analytics-id', 'page-title');
  });
});

describe('look parity with components/Heading', () => {
  const sizes = ['sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl'] as const;
  const weights = ['light', 'regular', 'medium', 'bold'] as const;

  it.each(sizes.flatMap(size => weights.map(weight => [size, weight] as const)))(
    'size %s, weight %s',
    async (size, weight) => {
      // The DS root has no data-slot of its own; lookParity pairs elements by it.
      expect(
        await lookParity(
          <Heading data-slot='heading' size={size} weight={weight}>
            Title
          </Heading>,
          <DsIndex.Heading data-slot='heading' size={size} weight={weight}>
            Title
          </DsIndex.Heading>,
        ),
      ).toBe('');
    },
  );
});
