import { describe, expect, it } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { Content, Positioner, Root, Trigger } from './Tooltip';

// Its own file: the focus patch runs once per document, on the first tooltip it sees.
describe('tooltip focus tracking', () => {
  it('chains through an accessor `focus` (a devtools or test hook) instead of throwing', () => {
    const proto = HTMLElement.prototype;
    const native = proto.focus;
    let current = native;
    Object.defineProperty(proto, 'focus', {
      configurable: true,
      get: () => current,
      set: (next: typeof native) => {
        current = next;
      },
    });
    expect(() =>
      render(
        <Root>
          <Trigger>Copy</Trigger>
          <Positioner>
            <Content>Copies the link</Content>
          </Positioner>
        </Root>,
      ),
    ).not.toThrow();
    // The patch went through the setter, and a script focus still focuses.
    expect(current).not.toBe(native);
    act(() => screen.getByRole('button', { name: 'Copy' }).focus());
    expect(screen.getByRole('button', { name: 'Copy' })).toHaveFocus();
    expect(screen.queryByRole('tooltip')).toBe(null);
  });
});
