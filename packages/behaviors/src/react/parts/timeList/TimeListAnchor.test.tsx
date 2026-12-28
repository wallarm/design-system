import { describe, expect, test } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { Control, List, Root } from './TimeList';
import { Anchor } from './TimeListAnchor';

describe('TimeListAnchor', () => {
  test('puts the list anchor on its child only while the child holds focus', async () => {
    render(
      <Root value='10:44' step={60}>
        <Control>
          <Anchor>
            <span role='spinbutton' tabIndex={0} aria-label='Hour' />
          </Anchor>
          <Anchor>
            <span role='spinbutton' tabIndex={0} aria-label='Minute' />
          </Anchor>
          <List aria-label='Times' />
        </Control>
      </Root>,
    );
    const hour = screen.getByRole('spinbutton', { name: 'Hour' });
    const minute = screen.getByRole('spinbutton', { name: 'Minute' });
    act(() => hour.focus());
    await act(() => Promise.resolve());
    const list = screen.getByRole('listbox');
    expect(hour.getAttribute('aria-controls')).toBe(list.id);
    expect(hour.getAttribute('aria-activedescendant')).toBeTruthy();
    expect(minute.getAttribute('aria-controls')).toBeNull();
    act(() => minute.focus());
    expect(hour.getAttribute('aria-controls')).toBeNull();
    expect(minute.getAttribute('aria-controls')).toBe(list.id);
  });
});
