import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { SearchInput } from './SearchInput';

const input = () => within(screen.getByTestId('search')).getByRole('textbox');

describe('SearchInput', () => {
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
    await userEvent.click(
      within(screen.getByTestId('search')).getByRole('button', { name: 'Clear' }),
    );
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

  it('keeps the fading clear button mounted and inert while empty', async () => {
    const onClear = rs.fn();
    render(<SearchInput data-testid='search' defaultValue='api' onClear={onClear} />);
    const clear = within(screen.getByTestId('search')).getByRole('button', { name: 'Clear' });

    await userEvent.click(clear);

    expect(within(screen.getByTestId('search')).getByRole('button', { hidden: true })).toBe(clear);
    expect(clear).toHaveClass('opacity-0', 'pointer-events-none');
    expect(clear).toBeDisabled();
    expect(clear).toHaveAttribute('aria-hidden', 'true');
    expect(clear).toHaveAttribute('tabindex', '-1');
    input().focus();
    clear.focus();
    expect(input()).toHaveFocus();
    fireEvent.click(clear);
    expect(onClear).toHaveBeenCalledTimes(1);

    await userEvent.type(input(), 'new');
    expect(within(screen.getByTestId('search')).getByRole('button', { name: 'Clear' })).toBe(clear);
    expect(clear).toBeEnabled();
    expect(clear).toHaveClass('opacity-100');
  });
});
