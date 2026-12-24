import { createRef } from 'react';

import { beforeEach, afterEach, describe, expect, it, rs } from '@rstest/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { ToggleButton } from '../ToggleButton';
import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator } from './index';

beforeEach(() => {
  rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(20);
  rs.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
});
afterEach(() => rs.restoreAllMocks());

describe('Toolbar', () => {
  it('has one tab stop across groups, skips separators and remembers mouse focus', async () => {
    render(
      <>
        <Toolbar aria-label='Editor' data-testid='tb'>
          <ToolbarButton data-testid='first'>First</ToolbarButton>
          <ToolbarGroup aria-label='Formatting'>
            <ToolbarButton data-testid='second'>Second</ToolbarButton>
          </ToolbarGroup>
          <ToolbarSeparator />
          <ToolbarButton data-testid='last'>Last</ToolbarButton>
        </Toolbar>
        <button data-testid='after'>After</button>
      </>,
    );
    await userEvent.tab();
    expect(screen.getByTestId('first')).toHaveFocus();
    fireEvent.keyDown(screen.getByTestId('first'), { key: 'ArrowRight' });
    expect(screen.getByTestId('second')).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByTestId('after')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByTestId('second')).toHaveFocus();
    screen.getByTestId('last').focus();
    expect(screen.getByTestId('last')).toHaveAttribute('tabindex', '0');
    expect(screen.getByTestId('tb').querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  });
  it('supports vertical bars and perpendicular separators', () => {
    render(
      <Toolbar aria-label='Vertical' orientation='vertical'>
        <ToolbarButton data-testid='a'>A</ToolbarButton>
        <ToolbarSeparator />
        <ToolbarButton data-testid='b'>B</ToolbarButton>
      </Toolbar>,
    );
    expect(screen.getByRole('toolbar')).toHaveAttribute('aria-orientation', 'vertical');
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'horizontal');
    screen.getByTestId('a').focus();
    fireEvent.keyDown(screen.getByTestId('a'), { key: 'ArrowDown' });
    expect(screen.getByTestId('b')).toHaveFocus();
  });
  it('preserves consumer key handlers and preventDefault', () => {
    const handler = rs.fn();
    render(
      <Toolbar
        aria-label='Actions'
        onKeyDown={event => {
          handler();
          event.preventDefault();
        }}
      >
        <ToolbarButton data-testid='a'>A</ToolbarButton>
        <ToolbarButton data-testid='b'>B</ToolbarButton>
      </Toolbar>,
    );
    screen.getByTestId('a').focus();
    fireEvent.keyDown(screen.getByTestId('a'), { key: 'ArrowRight' });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('a')).toHaveFocus();
  });
  it('leaves input arrows and cross-axis keys to their controls', () => {
    render(
      <Toolbar aria-label='Actions'>
        <ToolbarButton data-testid='a'>A</ToolbarButton>
        <input data-testid='input' />
      </Toolbar>,
    );
    screen.getByTestId('input').focus();
    expect(fireEvent.keyDown(screen.getByTestId('input'), { key: 'ArrowRight' })).toBe(true);
    screen.getByTestId('a').focus();
    expect(fireEvent.keyDown(screen.getByTestId('a'), { key: 'ArrowDown' })).toBe(true);
  });
  it('adopts ToggleButton but leaves ToggleGroup keys untouched', () => {
    render(
      <Toolbar aria-label='Actions'>
        <ToolbarButton data-testid='a'>A</ToolbarButton>
        <ToggleButton data-testid='toggle'>Toggle</ToggleButton>
        <div data-scope='toggle-group'>
          <button data-testid='nested'>Nested</button>
        </div>
      </Toolbar>,
    );
    screen.getByTestId('a').focus();
    fireEvent.keyDown(screen.getByTestId('a'), { key: 'ArrowRight' });
    expect(screen.getByTestId('toggle')).toHaveFocus();
    screen.getByTestId('nested').focus();
    expect(fireEvent.keyDown(screen.getByTestId('nested'), { key: 'ArrowRight' })).toBe(true);
  });
  it('forwards refs, root attributes, groups and cascaded IDs', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Toolbar aria-label='Actions' ref={ref} data-testid='tb' data-analytics-id='ROOT'>
        <ToolbarGroup aria-label='Tools' data-analytics-id='GROUP'>
          <ToolbarButton>Action</ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
      </Toolbar>,
    );
    expect(ref.current).toBe(screen.getByTestId('tb'));
    expect(screen.getByTestId('tb')).toHaveAttribute('data-analytics-id', 'ROOT');
    expect(screen.getByTestId('tb--group')).toHaveAttribute('data-analytics-id', 'GROUP');
    expect(screen.getByTestId('tb--button').tagName).toBe('BUTTON');
    expect(screen.getByTestId('tb--separator')).toHaveAttribute('role', 'separator');
  });
  it('does not generate IDs without a root and permits part overrides', () => {
    const { rerender, baseElement } = render(
      <Toolbar aria-label='Actions'>
        <ToolbarButton>Action</ToolbarButton>
      </Toolbar>,
    );
    expect(baseElement.querySelector('[data-testid]')).toBeNull();
    rerender(
      <Toolbar aria-label='Actions' data-testid='tb'>
        <ToolbarButton data-testid='override'>Action</ToolbarButton>
      </Toolbar>,
    );
    expect(screen.getByTestId('override')).toBeInTheDocument();
  });
  it.each([undefined, 'Copy'])(
    'forwards analytics with tooltip %s and preserves click capture',
    tooltip => {
      const captured = captureAnalyticsClicks();
      const clicked = rs.fn();
      render(
        <Toolbar aria-label='Actions'>
          <ToolbarButton
            data-testid='button'
            tooltip={tooltip}
            data-analytics-id='COPY'
            data-analytics-props=' { "scope": "selection" } '
            onClick={clicked}
          >
            Copy
          </ToolbarButton>
        </Toolbar>,
      );
      const button = screen.getByTestId('button');
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveAttribute('data-analytics-props', ' { "scope": "selection" } ');
      fireEvent.click(button);
      expect(captured).toHaveBeenCalledWith('COPY');
      expect(clicked).toHaveBeenCalledTimes(1);
    },
  );
  it('forwards analytics through asChild', () => {
    render(
      <Toolbar aria-label='Links'>
        <ToolbarButton
          asChild
          data-testid='link'
          data-analytics-id='DOCS'
          data-analytics-props=' {} '
        >
          <a href='/docs'>Docs</a>
        </ToolbarButton>
      </Toolbar>,
    );
    expect(screen.getByTestId('link').tagName).toBe('A');
    expect(screen.getByTestId('link')).toHaveAttribute('data-analytics-id', 'DOCS');
    expect(screen.getByTestId('link')).toHaveAttribute('data-analytics-props', ' {} ');
  });
  it('shows tooltip content on focus with the button ID cascade', async () => {
    render(
      <Toolbar aria-label='Tools' data-testid='tb'>
        <ToolbarButton tooltip='Copy text'>Copy</ToolbarButton>
      </Toolbar>,
    );
    await userEvent.tab();
    await waitFor(() =>
      expect(screen.getByTestId('tb--button--content')).toHaveTextContent('Copy text'),
    );
  });
});
