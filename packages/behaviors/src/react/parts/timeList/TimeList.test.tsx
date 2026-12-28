import { describe, expect, rs, test } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { type TimeListOptions, timeLabel } from '../../../primitives/timeList/timeListPrimitive';
import { Control, List, Option, Root, useTimeListState } from './TimeList';

function Field() {
  const anchor = useTimeListState((state, api) => api.anchorAttrs(state));
  return (
    <Control>
      <span role='spinbutton' tabIndex={0} aria-label='Hour' {...anchor} />
      <span role='spinbutton' tabIndex={0} aria-label='Minute' />
      <List aria-label='Times' />
    </Control>
  );
}

const renderList = (options: TimeListOptions = {}) =>
  render(
    <Root step={60} {...options}>
      <Field />
    </Root>,
  );
const hour = () => screen.getByRole('spinbutton', { name: 'Hour' });
const flush = () => act(() => Promise.resolve());

describe('timeList', () => {
  test('List renders its function children once per option', async () => {
    render(
      <Root value='01:00' step={360} defaultOpen>
        <Control>
          <List aria-label='Times'>
            {option => (
              <Option value={option.value}>
                {option.label}
                {option.selected && '*'}
              </Option>
            )}
          </List>
        </Control>
      </Root>,
    );
    await flush();
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual([
      '00:00',
      '06:00',
      '12:00',
      '18:00',
    ]);
  });

  test('labels follow the clock', () => {
    expect(timeLabel('14:30')).toBe('14:30');
    expect(timeLabel('14:30', 12)).toBe('02:30 PM');
    expect(timeLabel('00:00', 12)).toBe('12:00 AM');
  });

  test('focus opens it; the focused element names the list and the option closest to the value', async () => {
    renderList({ value: '10:44' });
    expect(screen.queryByRole('listbox')).toBeNull();
    act(() => hour().focus());
    await flush();
    const list = screen.getByRole('listbox');
    expect(screen.getAllByRole('option')).toHaveLength(24);
    // A spinbutton can't take `aria-expanded`; the list is named by `aria-controls`.
    expect(hour().getAttribute('aria-expanded')).toBeNull();
    expect(hour().getAttribute('aria-controls')).toBe(list.id);
    const active = document.getElementById(hour().getAttribute('aria-activedescendant') ?? '');
    expect(active?.textContent).toBe('11:00');
    expect(screen.getByRole('option', { name: '11:00' }).getAttribute('aria-selected')).toBe(
      'false',
    );
  });

  test('arrows wrap with focus kept on the segment; Enter picks and closes', async () => {
    const onPick = rs.fn();
    renderList({ onPick });
    act(() => hour().focus());
    await flush();
    fireEvent.keyDown(hour(), { key: 'ArrowUp' });
    expect(
      document.getElementById(hour().getAttribute('aria-activedescendant') ?? '')?.textContent,
    ).toBe('23:00');
    fireEvent.keyDown(hour(), { key: 'ArrowDown' });
    expect(
      document.getElementById(hour().getAttribute('aria-activedescendant') ?? '')?.textContent,
    ).toBe('00:00');
    expect(document.activeElement).toBe(hour());
    const enter = fireEvent.keyDown(hour(), { key: 'Enter' });
    expect(enter).toBe(false);
    expect(onPick).toHaveBeenCalledWith('00:00', expect.objectContaining({ reason: 'item-press' }));
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.keyDown(hour(), { key: 'Enter' });
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  test('Escape closes and is prevented; focus leaving closes', async () => {
    renderList();
    act(() => hour().focus());
    await flush();
    expect(fireEvent.keyDown(hour(), { key: 'Escape' })).toBe(false);
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.keyDown(hour(), { key: 'Enter' });
    expect(screen.getByRole('listbox')).toBeTruthy();
    act(() => screen.getByRole('spinbutton', { name: 'Minute' }).focus());
    expect(screen.getByRole('listbox')).toBeTruthy();
    act(() => screen.getByRole('spinbutton', { name: 'Minute' }).blur());
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  test('closing keeps a moved highlight: Escape, then Enter reopens on it and Enter picks it (DS)', async () => {
    const onPick = rs.fn();
    renderList({ onPick });
    act(() => hour().focus());
    await flush();
    fireEvent.keyDown(hour(), { key: 'ArrowDown' });
    fireEvent.keyDown(hour(), { key: 'ArrowDown' });
    fireEvent.keyDown(hour(), { key: 'Escape' });
    fireEvent.keyDown(hour(), { key: 'Enter' });
    expect(
      document.getElementById(hour().getAttribute('aria-activedescendant') ?? '')?.textContent,
    ).toBe('01:00');
    fireEvent.keyDown(hour(), { key: 'Enter' });
    expect(onPick).toHaveBeenCalledWith('01:00', expect.anything());
  });

  test('a click picks; a press on the list keeps the focus', async () => {
    const onPick = rs.fn();
    renderList({ value: '05:00', onPick });
    act(() => hour().focus());
    await flush();
    const option = screen.getByRole('option', { name: '07:00' });
    expect(screen.getByRole('option', { name: '05:00' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(fireEvent.mouseDown(option)).toBe(false);
    fireEvent.click(option);
    expect(onPick).toHaveBeenCalledWith('07:00', expect.anything());
  });

  test('disabled never opens', () => {
    renderList({ disabled: true });
    act(() => hour().focus());
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(hour().getAttribute('aria-controls')).toBeNull();
  });
});
