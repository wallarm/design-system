import { createRef } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { LineChartZoomPopoverConfirm } from './LineChartZoomPopoverConfirm';

describe('LineChartZoomPopoverConfirm', () => {
  it('uses the system button and forwards attributes, events, and its ref', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLButtonElement>();
    const click = rs.fn();
    const payload = '{ "action": "zoom" }';
    render(
      <LineChartZoomPopoverConfirm
        ref={ref}
        onClick={click}
        data-analytics-id='zoom'
        data-analytics-props={payload}
        className='text-xs'
      >
        Zoom in
      </LineChartZoomPopoverConfirm>,
    );
    const button = screen.getByRole('button', { name: 'Zoom in' });
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-keyshortcuts', 'Enter');
    expect(button).toHaveAttribute('data-analytics-id', 'zoom');
    expect(button).toHaveAttribute('data-analytics-props', payload);
    expect(button).toHaveClass('h-24', 'text-xs');
    expect(button).not.toHaveClass('active:not-disabled:scale-[.97]');
    await user.click(button);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('preserves disabled behavior', async () => {
    const user = userEvent.setup();
    const click = rs.fn();
    render(
      <LineChartZoomPopoverConfirm disabled onClick={click}>
        Zoom in
      </LineChartZoomPopoverConfirm>,
    );
    await user.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toBeDisabled();
    expect(click).not.toHaveBeenCalled();
  });
});
