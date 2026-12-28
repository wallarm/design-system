// The DS oracle: components/InlineEdit/InlineEditPreviewValue.test.tsx, unchanged but for this line, run on the lab twin.
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { InlineEdit } from './InlineEdit';
import { InlineEditPreviewValue } from './InlineEditPreviewValue';

describe('InlineEditPreviewValue', () => {
  it('truncates single-line by default', () => {
    render(
      <InlineEdit defaultValue='hello' data-testid='attr'>
        <InlineEditPreviewValue>hello</InlineEditPreviewValue>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--preview-value')).toHaveClass('truncate');
  });

  it('applies the line-clamp class when lineClamp is set', () => {
    render(
      <InlineEdit defaultValue='hello' data-testid='attr'>
        <InlineEditPreviewValue lineClamp={3}>hello</InlineEditPreviewValue>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--preview-value')).toHaveClass('line-clamp-3');
  });

  it('overrides inherited white-space so the clamp still wraps across lines', () => {
    // Regression: in a horizontal-orientation Attribute, AttributeValue's
    // own `truncate` sets `white-space: nowrap`, which is inherited and
    // would otherwise collapse a clamped value to a single line regardless
    // of `line-clamp-N`.
    render(
      <InlineEdit defaultValue='hello' data-testid='attr'>
        <InlineEditPreviewValue lineClamp={3}>hello</InlineEditPreviewValue>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--preview-value')).toHaveClass('whitespace-normal');
  });

  it('dims while a commit is loading', () => {
    render(
      <InlineEdit defaultValue='hello' status='loading' data-testid='attr'>
        <InlineEditPreviewValue>hello</InlineEditPreviewValue>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--preview-value')).toHaveClass('opacity-50');
  });
});
