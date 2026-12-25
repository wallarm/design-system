import { createRef } from 'react';

import { onTestFinished, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, within } from '@testing-library/react';

import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import {
  ActionBar,
  ActionBarActions,
  ActionBarSelection,
  ActionBarClear,
  ActionBarCount,
  ActionBarSelectAll,
} from './index';

describe('ActionBar', () => {
  it('gives the action row one tab stop', async () => {
    const width = rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
    const height = rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
    onTestFinished(() => {
      width.mockRestore();
      height.mockRestore();
    });
    render(
      <ActionBar count={1} data-testid='bar' onSelectAll={rs.fn()}>
        <ActionBarSelection />
      </ActionBar>,
    );
    const bar = await screen.findByTestId('bar');
    expect(bar.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
  });

  it('derives presence from count and supports an explicit override', async () => {
    const { rerender } = render(
      <ActionBar count={0}>
        <ActionBarSelection />
      </ActionBar>,
    );
    expect(screen.queryByRole('toolbar')).toBeNull();
    rerender(
      <ActionBar count={0} open>
        <ActionBarSelection />
      </ActionBar>,
    );
    expect(await screen.findByRole('toolbar', { name: 'Bulk actions' })).toBeInTheDocument();
  });
  it('announces updates in the portal and keeps the initial status empty', () => {
    const { container, rerender } = render(
      <ActionBar count={0}>
        <ActionBarSelection />
      </ActionBar>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('');
    expect(container).not.toContainElement(screen.getByRole('status'));
    rerender(
      <ActionBar count={2}>
        <ActionBarSelection />
      </ActionBar>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('2 selected');
    rerender(
      <ActionBar count={0}>
        <ActionBarSelection />
      </ActionBar>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Selection cleared');
  });
  it('renders absolute placement in place and forwards the ref', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ActionBar ref={ref} placement='absolute' count={1}>
        <ActionBarSelection />
      </ActionBar>,
    );
    expect(container).toContainElement(ref.current);
  });
  it('wires nested parts and composes consumer handlers before context actions', () => {
    const clear = rs.fn();
    const selectAll = rs.fn();
    const consumer = rs.fn();
    render(
      <ActionBar count={2} onClear={clear} onSelectAll={selectAll}>
        <ActionBarSelection>
          <div>
            <ActionBarCount />
            <ActionBarClear
              onClick={event => {
                consumer();
                event.preventDefault();
              }}
            />
            <ActionBarSelectAll />
          </div>
        </ActionBarSelection>
      </ActionBar>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(consumer).toHaveBeenCalledTimes(1);
    expect(clear).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }));
    expect(selectAll).toHaveBeenCalledTimes(1);
    expect(within(screen.getByRole('toolbar')).getByText('2 selected')).toBeInTheDocument();
  });
  it('disables Select all and leaves Escape to nested controls', () => {
    const clear = rs.fn();
    render(
      <ActionBar count={2} allSelected onSelectAll={rs.fn()} onClear={clear}>
        <ActionBarSelection />
      </ActionBar>,
    );
    expect(screen.getByRole('button', { name: 'Select all' })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Clear' }), { key: 'Escape' });
    expect(clear).not.toHaveBeenCalled();
  });
  it('omits Select all without a callback and supports standalone parts', () => {
    render(
      <>
        <ActionBar count={1}>
          <ActionBarSelection />
        </ActionBar>
        <ActionBarCount count={7} />
      </>,
    );
    expect(screen.queryByRole('button', { name: 'Select all' })).toBeNull();
    expect(screen.getByText('7 selected')).toBeInTheDocument();
  });
  it('cascades IDs and allows overrides', () => {
    render(
      <ActionBar count={1} data-testid='bar' onSelectAll={rs.fn()}>
        <ActionBarSelection />
        <ActionBarActions>
          <ActionBarClear data-testid='override' />
        </ActionBarActions>
      </ActionBar>,
    );
    for (const id of [
      'bar',
      'bar--selection',
      'bar--selection--count',
      'bar--selection--clear',
      'bar--selection--select-all',
      'bar--actions',
      'override',
    ]) {
      expect(screen.getByTestId(id)).toBeInTheDocument();
    }
  });
  it('renders no test IDs without a root ID', () => {
    const { baseElement } = render(
      <ActionBar count={1}>
        <ActionBarSelection />
        <ActionBarActions />
      </ActionBar>,
    );
    expect(baseElement.querySelector('[data-testid]')).toBeNull();
  });
  it('forwards analytics verbatim and preserves document click capture', () => {
    const captured = captureAnalyticsClicks();
    const handler = rs.fn();
    const clear = rs.fn();
    render(
      <ActionBar count={1} onClear={clear} data-testid='bar' data-analytics-id='BAR'>
        <ActionBarSelection>
          <ActionBarClear
            data-testid='clear'
            data-analytics-id='CLEAR'
            data-analytics-props=' { "area": "list" } '
            onClick={handler}
          />
        </ActionBarSelection>
      </ActionBar>,
    );
    const button = screen.getByTestId('clear');
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('data-analytics-props', ' { "area": "list" } ');
    fireEvent.click(button);
    expect(captured).toHaveBeenCalledWith('CLEAR');
    expect(handler).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalledTimes(1);
  });
  it('restores focus to the origin when closed with focus in the bar', () => {
    const { rerender } = render(
      <>
        <button data-testid='origin'>Select</button>
        <ActionBar count={1} placement='absolute'>
          <ActionBarSelection />
        </ActionBar>
      </>,
    );
    screen.getByTestId('origin').focus();
    screen.getByRole('button', { name: 'Clear' }).focus();
    rerender(
      <>
        <button data-testid='origin'>Select</button>
        <ActionBar count={0} placement='absolute'>
          <ActionBarSelection />
        </ActionBar>
      </>,
    );
    expect(screen.getByTestId('origin')).toHaveFocus();
  });
});
