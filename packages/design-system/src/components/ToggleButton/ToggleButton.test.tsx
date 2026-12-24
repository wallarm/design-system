import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { ToggleButton } from './ToggleButton';

describe('Transitions', () => {
  it.each([false, true])('transitions the ghost background when active is %s', active => {
    render(
      <ToggleButton data-testid='toggle' variant='ghost' active={active}>
        Wrap
      </ToggleButton>,
    );

    expect(screen.getByTestId('toggle')).toHaveClass(
      'transition-[color,background-color,border-color,box-shadow,opacity,scale]',
    );
  });
});

describe('Attribute pass-through', () => {
  it('forwards data-analytics-id to the <button>', () => {
    render(<ToggleButton data-analytics-id='TOGGLE_WRAP'>Wrap</ToggleButton>);

    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
  });

  it('forwards data-analytics-props JSON payload verbatim', () => {
    const payload = JSON.stringify({ feature: 'editor', flag: 'wrap' });

    render(
      <ToggleButton data-analytics-id='TOGGLE_WRAP' data-analytics-props={payload}>
        Wrap
      </ToggleButton>,
    );

    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
    expect(btn).toHaveAttribute('data-analytics-props', payload);
  });

  it('onToggle still fires when consumer attrs are present', async () => {
    const onToggle = rs.fn();

    render(
      <ToggleButton data-analytics-id='TOGGLE_WRAP' onToggle={onToggle}>
        Wrap
      </ToggleButton>,
    );

    await userEvent.click(screen.getByRole('button'));

    expect(onToggle).toHaveBeenCalledWith(true, expect.anything());
  });

  it('preserves data-analytics-id across toggle state changes', async () => {
    render(<ToggleButton data-analytics-id='TOGGLE_WRAP'>Wrap</ToggleButton>);

    const btn = screen.getByRole('button');
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');

    await userEvent.click(btn);
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');

    await userEvent.click(btn);
    expect(btn).toHaveAttribute('data-analytics-id', 'TOGGLE_WRAP');
  });
});

describe('aria-pressed', () => {
  it('reflects the uncontrolled state', async () => {
    render(<ToggleButton data-testid='toggle'>Wrap</ToggleButton>);

    const btn = screen.getByTestId('toggle');
    expect(btn).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(btn);
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });

  it('starts from defaultValue', () => {
    render(
      <ToggleButton data-testid='toggle' defaultValue>
        Wrap
      </ToggleButton>,
    );

    expect(screen.getByTestId('toggle')).toHaveAttribute('aria-pressed', 'true');
  });

  it('follows the controlled active prop', () => {
    const { rerender } = render(
      <ToggleButton data-testid='toggle' active={false}>
        Wrap
      </ToggleButton>,
    );
    expect(screen.getByTestId('toggle')).toHaveAttribute('aria-pressed', 'false');

    rerender(
      <ToggleButton data-testid='toggle' active>
        Wrap
      </ToggleButton>,
    );
    expect(screen.getByTestId('toggle')).toHaveAttribute('aria-pressed', 'true');
  });

  it('is dropped when the consumer gives a non-button role', () => {
    render(
      <ToggleButton data-testid='toggle' role='radio' aria-checked active>
        3
      </ToggleButton>,
    );

    expect(screen.getByTestId('toggle')).not.toHaveAttribute('aria-pressed');
  });

  it('is dropped on a disclosure that sets aria-expanded', () => {
    render(
      <ToggleButton data-testid='toggle' aria-expanded={false}>
        Expand
      </ToggleButton>,
    );

    expect(screen.getByTestId('toggle')).not.toHaveAttribute('aria-pressed');
  });
});
