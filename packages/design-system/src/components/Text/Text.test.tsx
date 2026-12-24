import { createRef } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { Text } from './Text';

describe('Text', () => {
  it('preserves authored line breaks while opting into pretty wrapping', () => {
    const body = 'First line\nSecond line';
    render(<Text data-testid='text'>{body}</Text>);

    expect(screen.getByTestId('text')).toHaveClass('whitespace-pre-wrap', 'text-pretty');
    expect(screen.getByTestId('text').textContent).toBe(body);
  });

  it('keeps pretty wrapping off truncated and clamped text, and restores it when unclamped', () => {
    const { rerender } = render(
      <Text data-testid='text' truncate>
        Body
      </Text>,
    );
    expect(screen.getByTestId('text')).toHaveClass('truncate');
    expect(screen.getByTestId('text')).not.toHaveClass('text-pretty');

    rerender(
      <Text data-testid='text' lineClamp={2}>
        Body
      </Text>,
    );
    expect(screen.getByTestId('text')).toHaveClass('line-clamp-2');
    expect(screen.getByTestId('text')).not.toHaveClass('text-pretty');

    rerender(
      <Text data-testid='text' lineClamp={0}>
        Body
      </Text>,
    );
    expect(screen.getByTestId('text')).toHaveClass('text-pretty');
    expect(screen.getByTestId('text')).not.toHaveClass('line-clamp-2');
  });

  it('renders a paragraph by default', () => {
    render(<Text data-testid='text'>Body</Text>);

    expect(screen.getByTestId('text').tagName).toBe('P');
  });

  it('renders the element given in as, with the same classes and ref', () => {
    const ref = createRef<HTMLElement>();
    render(
      <Text as='span' size='sm' weight='medium' ref={ref} data-testid='text'>
        Inline
      </Text>,
    );

    const text = screen.getByTestId('text');
    expect(text.tagName).toBe('SPAN');
    expect(text).toHaveClass('text-sm', 'font-medium');
    expect(ref.current).toBe(text);
  });

  it('puts the styles on the child with asChild, ignoring as', () => {
    render(
      <Text as='div' size='sm' asChild data-testid='text'>
        <label htmlFor='field'>Label</label>
      </Text>,
    );

    const text = screen.getByTestId('text');
    expect(text.tagName).toBe('LABEL');
    expect(text).toHaveClass('text-sm');
  });
});
