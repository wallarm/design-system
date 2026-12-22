import { createRef } from 'react';

import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { Text } from './Text';

describe('Text', () => {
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
