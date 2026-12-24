// The lab Indicator (the DS one, re-exported): the same look for every size and colour, the
// consumer attributes on the span, and the same public API as components/Indicator.

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import * as DsIndex from '../../../components/Indicator';
import { lookParity } from '../../testing/lookParity';
import * as LabIndex from './index';
import { Indicator } from './index';

const sizes = ['sm', 'md'] as const;
const colors = ['info', 'brand', 'danger', 'warning', 'success', 'ai'] as const;

describe('look parity with components/Indicator', () => {
  for (const size of sizes) {
    for (const color of colors) {
      it(`${size}, ${color}`, async () => {
        expect(
          await lookParity(
            <Indicator size={size} color={color} />,
            <DsIndex.Indicator size={size} color={color} />,
          ),
        ).toBe('');
      });
    }
  }
});

describe('Indicator', () => {
  it('forwards consumer attributes and className to the span', () => {
    render(
      <Indicator
        id='dot'
        className='ml-4'
        data-analytics-id='status-dot'
        data-testid='indicator'
      />,
    );
    const dot = screen.getByTestId('indicator');
    expect(dot.tagName).toBe('SPAN');
    expect(dot).toHaveAttribute('id', 'dot');
    expect(dot).toHaveAttribute('data-analytics-id', 'status-dot');
    expect(dot).toHaveAttribute('data-slot', 'indicator');
    expect(dot).toHaveClass('ml-4');
  });

  it('exports what the DS index exports', () => {
    expect(Object.keys(LabIndex).sort()).toEqual(Object.keys(DsIndex).sort());
    expect(LabIndex.Indicator).toBe(DsIndex.Indicator);
  });
});
