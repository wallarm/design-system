// The DS oracle: components/InlineEdit/InlineEditInput.test.tsx, unchanged but for this line, run on the lab twin.
import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { byTestId } from '../../testing/dom';
import { InlineEdit } from './InlineEdit';
import { InlineEditControl } from './InlineEditControl';
import { InlineEditInput } from './InlineEditInput';
import { InlineEditNumber } from './InlineEditNumber';
import { InlineEditTextarea } from './InlineEditTextarea';

describe('InlineEditInput', () => {
  it('binds the draft value and updates it on typing', async () => {
    const onChange = rs.fn();
    render(
      <InlineEdit defaultEdit defaultValue='ab' onValueChange={onChange} data-testid='attr'>
        <InlineEditControl>
          <InlineEditInput />
        </InlineEditControl>
      </InlineEdit>,
    );
    const input = byTestId('attr--input', HTMLInputElement);
    expect(input.value).toBe('ab');
    await userEvent.type(input, 'c');
    expect(onChange).toHaveBeenLastCalledWith('abc');
  });

  it('forwards arbitrary data-* to the real input node (metrics)', () => {
    render(
      <InlineEdit defaultEdit defaultValue='ab' data-testid='attr'>
        <InlineEditControl>
          <InlineEditInput data-analytics-id='ATTR_INPUT' />
        </InlineEditControl>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--input')).toHaveAttribute('data-analytics-id', 'ATTR_INPUT');
  });

  it('marks the input invalid when the edit is in error', () => {
    render(
      <InlineEdit defaultEdit defaultValue='ab' status='error' data-testid='attr'>
        <InlineEditControl>
          <InlineEditInput />
        </InlineEditControl>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--input')).toHaveAttribute('aria-invalid', 'true');
  });

  it('defaults to the inline-edit (28px) size, matching the rest of InlineEdit', () => {
    render(
      <InlineEdit defaultEdit defaultValue='ab' data-testid='attr'>
        <InlineEditControl>
          <InlineEditInput />
        </InlineEditControl>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--input')).toHaveClass('h-28');
  });
});

describe('InlineEditTextarea', () => {
  it('forwards arbitrary data-* to the real textarea node (metrics)', () => {
    render(
      <InlineEdit defaultEdit defaultValue='ab' data-testid='attr'>
        <InlineEditControl>
          <InlineEditTextarea data-analytics-id='ATTR_TEXTAREA' />
        </InlineEditControl>
      </InlineEdit>,
    );
    const node = screen.getByTestId('attr--input');
    expect(node.tagName).toBe('TEXTAREA');
    expect(node).toHaveAttribute('data-analytics-id', 'ATTR_TEXTAREA');
  });

  it('defaults to the inline-edit (64px min-height, 4px padding) size, matching the rest of InlineEdit', () => {
    render(
      <InlineEdit defaultEdit defaultValue='ab' data-testid='attr'>
        <InlineEditControl>
          <InlineEditTextarea />
        </InlineEditControl>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--input')).toHaveClass('min-h-[64px]');
    expect(screen.getByTestId('attr--input')).toHaveClass('py-4');
  });
});

describe('InlineEditNumber', () => {
  // Documented closed-target gap: NumberInput forwards consumer props to its
  // Ark `Root` wrapper, not the inner `<input>`. Click analytics still resolve
  // via `closest('[data-analytics-id]')`, but the attribute is not on the real
  // focusable node. See ANALYTICS_GAPS.md — the durable fix lives in NumberInput.
  it('forwards arbitrary data-* (currently to the NumberInput wrapper)', () => {
    render(
      <InlineEdit defaultEdit defaultValue='8443' data-testid='attr'>
        <InlineEditControl>
          <InlineEditNumber data-analytics-id='ATTR_NUMBER' />
        </InlineEditControl>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--input')).toHaveAttribute('data-analytics-id', 'ATTR_NUMBER');
  });

  it('defaults to the inline-edit (28px) size, matching the rest of InlineEdit', () => {
    render(
      <InlineEdit defaultEdit defaultValue='8443' data-testid='attr'>
        <InlineEditControl>
          <InlineEditNumber />
        </InlineEditControl>
      </InlineEdit>,
    );
    expect(screen.getByTestId('attr--input')).toHaveClass('h-28');
  });
});
