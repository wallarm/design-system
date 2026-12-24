import { createRef } from 'react';

import { describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { Badge } from './Badge';

describe('Badge interactions', () => {
  it('keeps display badges out of the tab order', () => {
    render(<Badge data-testid='badge'>Status</Badge>);
    expect(screen.getByTestId('badge')).not.toHaveAttribute('role');
    expect(screen.getByTestId('badge')).not.toHaveAttribute('tabindex');
  });

  it('activates with Enter and Space and forwards attributes, refs and bubbling clicks', async () => {
    const onClick = rs.fn();
    const onKeyDown = rs.fn();
    const parentClick = captureAnalyticsClicks();
    const ref = createRef<HTMLDivElement>();
    const payload = '{ "label": "raw" }';
    render(
      <div>
        <Badge
          ref={ref}
          onClick={onClick}
          onKeyDown={onKeyDown}
          data-analytics-id='status'
          data-analytics-props={payload}
          id='status'
        >
          Status
        </Badge>
      </div>,
    );
    const badge = screen.getByRole('button', { name: 'Status' });
    expect(badge).toHaveAttribute('data-analytics-props', payload);
    expect(badge).toHaveAttribute('data-analytics-id', 'status');
    expect(badge).toHaveAttribute('id', 'status');
    expect(ref.current).toBe(badge);
    const user = userEvent.setup();
    await user.tab();
    expect(badge).toHaveFocus();
    await user.keyboard('{Enter} ');
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(parentClick).toHaveBeenCalledTimes(2);
    expect(onKeyDown).toHaveBeenCalledTimes(2);
  });

  it('respects cancelled keys, nested targets and repeated keydowns', () => {
    const onClick = rs.fn();
    const { rerender } = render(
      <Badge onClick={onClick} onKeyDown={event => event.preventDefault()}>
        Status
      </Badge>,
    );
    fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' });
    expect(onClick).not.toHaveBeenCalled();
    rerender(
      <Badge onClick={onClick}>
        <span data-testid='child'>Status</span>
      </Badge>,
    );
    fireEvent.keyDown(screen.getByTestId('child'), { key: 'Enter' });
    fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter', repeat: true });
    expect(onClick).not.toHaveBeenCalled();
  });

  it('lets a slotted native button activate once and keeps its attributes', async () => {
    const onClick = rs.fn();
    render(
      <Badge asChild onClick={onClick} data-analytics-id='native'>
        <button type='button'>Native</button>
      </Badge>,
    );
    const button = screen.getByRole('button', { name: 'Native' });
    expect(button).not.toHaveAttribute('role');
    expect(button).not.toHaveAttribute('tabindex');
    expect(button).toHaveAttribute('data-analytics-id', 'native');
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{Enter} ');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('preserves native link semantics and supplies button semantics to an anchor without href', () => {
    const onClick = rs.fn();
    const { rerender } = render(
      <Badge asChild onClick={onClick}>
        <a href='#status'>Status</a>
      </Badge>,
    );
    expect(screen.getByRole('link')).not.toHaveAttribute('role');
    rerender(
      <Badge asChild onClick={onClick}>
        {/* oxlint-disable-next-line jsx-a11y/anchor-is-valid -- Badge supplies button semantics to this href-less child. */}
        <a>Status</a>
      </Badge>,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
