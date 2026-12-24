import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { Heading } from './Heading';

describe('Heading wrapping', () => {
  it('balances a title only while it is neither truncated nor clamped', () => {
    const { rerender } = render(<Heading data-testid='title'>Title</Heading>);
    expect(screen.getByTestId('title')).toHaveClass('text-balance');

    rerender(
      <Heading data-testid='title' truncate>
        Title
      </Heading>,
    );
    expect(screen.getByTestId('title')).toHaveClass('truncate');
    expect(screen.getByTestId('title')).not.toHaveClass('text-balance');

    rerender(
      <Heading data-testid='title' lineClamp={2}>
        Title
      </Heading>,
    );
    expect(screen.getByTestId('title')).toHaveClass('line-clamp-2');
    expect(screen.getByTestId('title')).not.toHaveClass('text-balance');

    rerender(
      <Heading data-testid='title' lineClamp={0}>
        Title
      </Heading>,
    );
    expect(screen.getByTestId('title')).toHaveClass('text-balance');
    expect(screen.getByTestId('title')).not.toHaveClass('line-clamp-2');
  });
});
