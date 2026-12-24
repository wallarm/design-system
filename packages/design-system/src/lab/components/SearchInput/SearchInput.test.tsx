// The lab SearchInput against DS SearchInput: every components/SearchInput/SearchInput.test.tsx
// case, the onClear order, the kept clear button, Escape, look parity, analytics and test ids.
import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { SearchInput } from '.';
import { SearchInput as DsSearchInput } from '../../../components/SearchInput';
import { query } from '../../testing/dom';
import { lookParity } from '../../testing/lookParity';

const input = () => within(screen.getByTestId('search')).getByRole('textbox');
// The clear button, also while it's hidden (`aria-hidden`, `inert`), which has no role then.
const clear = () =>
  query(screen.getByTestId('search'), 'button[aria-label="Clear"]', HTMLButtonElement);

describe('SearchInput (DS cases)', () => {
  it('renders without value or onChange and keeps what the user types', async () => {
    render(<SearchInput data-testid='search' />);
    expect(input()).toHaveValue('');
    await userEvent.type(input(), 'rules');
    expect(input()).toHaveValue('rules');
  });

  it('clears an uncontrolled value and reports it', async () => {
    const onChange = rs.fn();
    render(<SearchInput data-testid='search' defaultValue='api' onChange={onChange} />);
    expect(input()).toHaveValue('api');
    await userEvent.click(clear());
    expect(input()).toHaveValue('');
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('stays controlled when value is given', async () => {
    const onChange = rs.fn();
    render(<SearchInput data-testid='search' value='fixed' onChange={onChange} />);
    await userEvent.type(input(), 'x');
    expect(onChange).toHaveBeenLastCalledWith('fixedx');
    expect(input()).toHaveValue('fixed');
  });
});

describe('the clear button', () => {
  it('calls onClear before onChange(""), and puts focus back in the field (UI SDK’s)', async () => {
    const calls: string[] = [];
    render(
      <SearchInput
        data-testid='search'
        defaultValue='api'
        onClear={() => calls.push('clear')}
        onChange={value => calls.push(`change:${value}`)}
      />,
    );
    await userEvent.click(clear());
    expect(calls).toEqual(['clear', 'change:']);
    expect(input()).toHaveFocus();
  });

  it('stays in place, hidden and disabled, while there is nothing to clear', async () => {
    render(<SearchInput data-testid='search' />);
    expect(clear()).toHaveAttribute('aria-hidden', 'true');
    expect(clear()).toBeDisabled();
    expect(clear().className).toContain('invisible');
    await userEvent.type(input(), 'a');
    expect(clear()).not.toBeDisabled();
    expect(clear()).toHaveAttribute('tabindex', '-1');
    expect(clear()).toHaveAttribute('aria-hidden', 'false');
  });

  it('stays hidden while disabled, even with a value', () => {
    render(<SearchInput data-testid='search' defaultValue='api' disabled />);
    expect(clear()).toBeDisabled();
    expect(clear()).toHaveAttribute('aria-hidden', 'true');
  });

  it('Escape in a filled field clears it (new, like a native search field)', () => {
    const onChange = rs.fn();
    render(<SearchInput data-testid='search' defaultValue='api' onChange={onChange} />);
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(input()).toHaveValue('');
    expect(onChange).toHaveBeenLastCalledWith('');
  });
});

describe('look parity with DS SearchInput', () => {
  const states: [string, Record<string, unknown>][] = [
    ['Basic', {}],
    ['WithValue', { defaultValue: 'attacks' }],
    ['Disabled', { defaultValue: 'locked', disabled: true }],
    ['Size small', { size: 'small' }],
  ];
  for (const [name, props] of states) {
    it(`matches in ${name}`, async () => {
      // The input-group primitives mark the field and the group; the clear button is a part
      // (`input-clear`), DS's a plain button, compared by its classes below.
      const disabled = { input: ['data-disabled'], 'search-input': ['data-disabled'] };
      const filled = { 'search-input': ['data-filled'] };
      const labOnlyAttrs = props.disabled ? disabled : props.defaultValue ? filled : {};
      expect(
        await lookParity(<SearchInput {...props} />, <DsSearchInput {...props} />, {
          labOnlyAttrs,
          ignoreSlots: ['input-clear'],
        }),
      ).toBe('');
      const classes = (el: HTMLElement) =>
        (el.querySelector('button')?.className ?? '').split(' ').sort();
      const lab = render(<SearchInput {...props} />).container;
      const ds = render(<DsSearchInput {...props} />).container;
      expect(classes(lab)).toEqual(classes(ds));
    });
  }
});

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the <input> and test ids to the group', () => {
    render(<SearchInput data-testid='search' data-analytics-id='HOST_SEARCH' />);
    expect(screen.getByTestId('search')).toHaveAttribute('data-slot', 'search-input');
    expect(input()).toHaveAttribute('data-analytics-id', 'HOST_SEARCH');
    expect(screen.getAllByTestId('search--addon')).toHaveLength(2);
  });
});
