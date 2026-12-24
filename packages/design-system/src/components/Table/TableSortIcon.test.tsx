import { expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { TestIdProvider } from '../../utils/testId';
import { TableSortIcon } from './TableSortIcon';

it('keeps all glyph nodes mounted across sort changes so opacity can reverse', () => {
  const { rerender } = render(
    <TestIdProvider value='table'>
      <TableSortIcon direction={false} />
    </TestIdProvider>,
  );
  const icon = screen.getByTestId('table--sort-icon');
  const glyphs = Array.from(icon.children);
  expect(glyphs).toHaveLength(3);
  expect(glyphs[2]).toHaveClass('opacity-100');

  rerender(
    <TestIdProvider value='table'>
      <TableSortIcon direction='asc' />
    </TestIdProvider>,
  );
  expect(Array.from(icon.children)).toEqual(glyphs);
  expect(glyphs[0]).toHaveClass('opacity-100');
  expect(glyphs[2]).toHaveClass('opacity-0');

  rerender(
    <TestIdProvider value='table'>
      <TableSortIcon direction='desc' />
    </TestIdProvider>,
  );
  expect(Array.from(icon.children)).toEqual(glyphs);
  expect(glyphs[0]).toHaveClass('opacity-0');
  expect(glyphs[1]).toHaveClass('opacity-100');
  expect(icon).toHaveAttribute('aria-hidden', 'true');
});
