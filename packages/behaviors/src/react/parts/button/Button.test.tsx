// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// packages/core/test/button.test.ts (the state and announcement cases, through the part),
// packages/react/test/button.test.tsx and packages/core/test/svg-button-keys.test.ts. Ours: the
// `pending` option, the type default, fieldsets, no data-state, and the tooltip trigger composition.
import type { ComponentProps, MouseEvent } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';

import { setAnnouncer } from '../../../behaviors/platform/announce';
import { withSource } from '../../../kernel/source';
import { Root as TooltipRoot, Trigger as TooltipTrigger } from '../tooltip/Tooltip';
import { Root as Button } from './Button';

const settle = () => act(() => new Promise(resolve => setTimeout(resolve)));
const announcements: string[] = [];
const warn = rs.spyOn(console, 'warn').mockImplementation(() => undefined);
beforeEach(() => {
  announcements.length = 0;
  setAnnouncer(text => announcements.push(text));
});
afterEach(() => {
  setAnnouncer(undefined);
  rs.useRealTimers();
  warn.mockClear();
});

const btn = () => screen.getByRole('button');

describe('button (core)', () => {
  it('the next press clears the last error, and a success keeps it clear', async () => {
    let fail = true;
    const errors: unknown[] = [];
    render(
      <Button
        onClick={() => (fail ? Promise.reject('offline') : Promise.resolve())}
        onActionError={error => errors.push(error)}
      >
        Save
      </Button>,
    );
    fireEvent.click(btn());
    await settle();
    expect(errors).toEqual(['offline']);
    fail = false;
    fireEvent.click(btn());
    expect(btn()).toHaveAttribute('aria-busy', 'true');
    await settle();
    expect(btn()).not.toHaveAttribute('aria-busy');
    expect(errors).toEqual(['offline']);
  });

  it('a handler that throws sets the error without going pending', () => {
    const onActionError = rs.fn();
    render(
      <Button
        onClick={() => {
          throw 'broken';
        }}
        onActionError={onActionError}
      >
        Save
      </Button>,
    );
    fireEvent.click(btn());
    expect(onActionError).toHaveBeenCalledWith('broken');
    expect(btn()).not.toHaveAttribute('aria-busy');
  });

  it('a failed action warns with the error in development, thrown or rejected', async () => {
    render(
      <>
        <Button
          onClick={() => {
            throw new Error('boom');
          }}
        >
          A
        </Button>
        <Button onClick={() => Promise.reject(new Error('Offline'))}>B</Button>
      </>,
    );
    fireEvent.click(screen.getByText('A'));
    fireEvent.click(screen.getByText('B'));
    await settle();
    expect(warn.mock.calls.map(([text]) => String(text))).toEqual([
      expect.stringMatching(/boom.*\(WDS-B031\)/),
      expect.stringMatching(/Offline.*\(WDS-B031\)/),
    ]);
  });

  it('a successful action warns nothing', async () => {
    render(<Button onClick={() => Promise.resolve()}>Save</Button>);
    fireEvent.click(btn());
    await settle();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('pending announcement', () => {
  // A press whose Promise settles only when `finish` is called.
  function slowButton(props: Omit<ComponentProps<typeof Button>, 'onClick'> = {}) {
    let finish: () => void = () => undefined;
    const view = render(
      <Button {...props} onClick={() => new Promise<void>(resolve => (finish = resolve))}>
        Save
      </Button>,
    );
    fireEvent.click(btn());
    return { ...view, finish: () => act(async () => finish()) };
  }

  it('says nothing before a second, then Loading once', async () => {
    rs.useFakeTimers();
    const { finish } = slowButton();
    act(() => rs.advanceTimersByTime(999));
    expect(announcements).toEqual([]);
    act(() => rs.advanceTimersByTime(1));
    expect(announcements).toEqual(['Loading']);
    act(() => rs.advanceTimersByTime(5000));
    await finish();
    expect(announcements).toEqual(['Loading']);
  });

  it('an action that settles within a second says nothing', async () => {
    rs.useFakeTimers();
    const { finish } = slowButton();
    act(() => rs.advanceTimersByTime(500));
    await finish();
    act(() => rs.advanceTimersByTime(2000));
    expect(announcements).toEqual([]);
  });

  it('a button that leaves the page while pending says nothing', () => {
    rs.useFakeTimers();
    const { unmount } = slowButton();
    unmount();
    act(() => rs.advanceTimersByTime(2000));
    expect(announcements).toEqual([]);
  });

  it('pendingAnnouncement replaces the text, and an empty one says nothing', () => {
    rs.useFakeTimers();
    slowButton({ pendingAnnouncement: 'Chargement' }).unmount();
    expect(announcements).toEqual([]);
    slowButton({ pendingAnnouncement: 'Chargement' });
    act(() => rs.advanceTimersByTime(1000));
    expect(announcements).toEqual(['Chargement']);
    announcements.length = 0;
  });

  it('a pending button is aria-disabled until it settles, without the native attribute', async () => {
    const { finish } = slowButton();
    expect(btn()).toHaveAttribute('aria-disabled', 'true');
    expect(btn()).not.toBeDisabled();
    expect(btn()).toHaveAttribute('data-pending', '');
    await finish();
    await settle();
    expect(btn()).not.toHaveAttribute('aria-disabled');
  });

  it('a button disabled anyway stays aria-disabled after it settles', async () => {
    const { finish, rerender } = slowButton({ focusableWhenDisabled: true });
    rerender(
      <Button focusableWhenDisabled disabled>
        Save
      </Button>,
    );
    await finish();
    await settle();
    expect(btn()).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('Button (react)', () => {
  it('a press hands the handler its event and how the button was pressed', () => {
    const calls: [string, string][] = [];
    render(<Button onClick={(event, { source }) => calls.push([event.type, source])}>Save</Button>);
    act(() => withSource('agent', () => btn().click()));
    expect(calls).toEqual([['click', 'agent']]);
  });

  it('a disabled or pending button tells a router link that runs after it not to navigate', () => {
    const navigations: string[] = [];
    // Like Next.js's Link: it calls the onClick it was given, then reads React's event.
    function RouterLink({ onClick, ...props }: ComponentProps<'a'>) {
      return (
        // oxlint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a router link, as Next.js's: its href and children come in through props
        <a
          {...props}
          onClick={event => {
            onClick?.(event);
            if (!event.defaultPrevented) navigations.push(props.href ?? '');
            event.preventDefault();
          }}
        />
      );
    }
    const { container } = render(
      <>
        <Button asChild>
          <RouterLink href='/enabled'>Enabled</RouterLink>
        </Button>
        <Button disabled asChild>
          <RouterLink href='/disabled'>Disabled</RouterLink>
        </Button>
        <Button onClick={() => new Promise(() => undefined)} asChild>
          <RouterLink href='/pending'>Pending</RouterLink>
        </Button>
      </>,
    );
    for (const link of container.querySelectorAll('a')) act(() => link.click());
    act(() => container.querySelectorAll('a')[2]?.click());
    expect(navigations).toEqual(['/enabled', '/pending']);
  });

  // packages/web/test/button.test.ts (UI SDK 72c07f85).
  it('a disabled link without an href keeps its link role', () => {
    render(
      <Button disabled asChild>
        {/* oxlint-disable-next-line jsx-a11y/anchor-is-valid -- the case is a disabled link with no href */}
        <a role='link' aria-disabled='true'>
          View order
        </a>
      </Button>,
    );
    const link = screen.getByText('View order');
    expect(link.getAttribute('role')).toBe('link');
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('tabindex')).not.toBe('0');
  });

  it('Enter and Space press a button rendered as an SVG element', async () => {
    const action = rs.fn();
    render(
      <svg>
        <Button asChild onClick={action}>
          <g data-testid='node' />
        </Button>
      </svg>,
    );
    const el = screen.getByTestId('node');
    fireEvent.keyDown(el, { key: 'Enter' });
    fireEvent.keyDown(el, { key: ' ' });
    fireEvent.keyUp(el, { key: ' ' });
    expect(action).toHaveBeenCalledTimes(2);
  });

  // Ours from here.
  it('a press runs once, and a press during a pending one is refused and prevented', () => {
    const action = rs.fn(() => new Promise(() => undefined));
    render(<Button onClick={action}>Save</Button>);
    fireEvent.click(btn());
    expect(fireEvent.click(btn())).toBe(false);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it('is type="button" by default; type="submit" submits its form', () => {
    const onSubmit = rs.fn((event: { preventDefault(): void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button data-testid='plain'>Plain</Button>
        <Button type='submit' data-testid='submit'>
          Submit
        </Button>
      </form>,
    );
    expect(screen.getByTestId('plain')).toHaveAttribute('type', 'button');
    fireEvent.click(screen.getByTestId('plain'));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('submit'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('disabled is native by default; focusableWhenDisabled keeps the tab stop with aria-disabled', async () => {
    const onClick = rs.fn();
    render(
      <>
        <Button disabled onClick={onClick} data-testid='native'>
          Native
        </Button>
        <Button disabled focusableWhenDisabled onClick={onClick} data-testid='focusable'>
          Focusable
        </Button>
      </>,
    );
    const native = screen.getByTestId('native');
    const focusable = screen.getByTestId('focusable');
    expect(native).toBeDisabled();
    expect(native).not.toHaveAttribute('aria-disabled');
    expect(native).toHaveAttribute('data-disabled', '');
    expect(focusable).not.toBeDisabled();
    expect(focusable).toHaveAttribute('aria-disabled', 'true');
    await userEvent.tab();
    expect(focusable).toHaveFocus();
    expect(fireEvent.click(focusable)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('pending (the option) is aria-busy and refuses presses, focus kept', () => {
    const onClick = rs.fn();
    const { rerender } = render(<Button onClick={onClick}>Save</Button>);
    act(() => btn().focus());
    rerender(
      <Button pending onClick={onClick}>
        Save
      </Button>,
    );
    expect(btn()).toHaveFocus();
    expect(btn()).toHaveAttribute('aria-busy', 'true');
    expect(btn()).toHaveAttribute('aria-disabled', 'true');
    expect(btn()).toHaveAttribute('data-pending', '');
    fireEvent.click(btn());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('a disabled fieldset disables it', async () => {
    render(
      <fieldset disabled>
        <Button>Save</Button>
      </fieldset>,
    );
    await act(async () => undefined);
    expect(btn()).toHaveAttribute('data-disabled', '');
  });

  it('a link host stays a link; another host becomes a button with a tab stop', () => {
    render(
      <>
        <Button asChild disabled>
          <a href='/x'>Link</a>
        </Button>
        <Button asChild>
          <span>Span</span>
        </Button>
      </>,
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).toHaveAttribute('tabindex', '-1');
    expect(link).not.toHaveAttribute('type');
    expect(link).not.toHaveAttribute('disabled');
    const span = screen.getByRole('button', { name: 'Span' });
    expect(span).toHaveAttribute('tabindex', '0');
  });

  it('writes no data-state', () => {
    render(<Button>Save</Button>);
    expect(btn()).not.toHaveAttribute('data-state');
  });

  it('under TooltipTrigger asChild it keeps both handlers and the aria of both', async () => {
    const onClick = rs.fn();
    const onTriggerClick = rs.fn();
    render(
      <TooltipRoot openDelay={0}>
        <TooltipTrigger asChild onClick={onTriggerClick}>
          <Button pending={false} focusableWhenDisabled onClick={onClick} aria-label='Copy'>
            C
          </Button>
        </TooltipTrigger>
      </TooltipRoot>,
    );
    const el = screen.getByRole('button', { name: 'Copy' });
    await userEvent.tab();
    expect(el).toHaveAttribute('aria-describedby');
    expect(el).toHaveAttribute('data-state', 'open');
    await userEvent.click(el);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onTriggerClick).toHaveBeenCalledTimes(1);
    expect(el).toHaveAttribute('data-state');
    expect(el).toHaveAttribute('type', 'button');
  });

  it('a disabled button under a tooltip trigger keeps its tooltip with focusableWhenDisabled', async () => {
    const onClick = rs.fn();
    render(
      <TooltipRoot openDelay={0} closeDelay={0}>
        <TooltipTrigger asChild>
          <Button disabled focusableWhenDisabled onClick={onClick}>
            Delete
          </Button>
        </TooltipTrigger>
      </TooltipRoot>,
    );
    await userEvent.tab();
    expect(btn()).toHaveFocus();
    expect(btn()).toHaveAttribute('aria-disabled', 'true');
    expect(btn()).toHaveAttribute('aria-describedby');
    await userEvent.click(btn());
    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders the same on the server', () => {
    expect(renderToString(<Button disabled>Save</Button>)).toBe(
      '<button data-slot="button" type="button" disabled="" data-disabled="">Save</button>',
    );
  });

  it('the handler gets React’s event, whose stopPropagation stops a row click', () => {
    const row = rs.fn();
    render(
      // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a row's click handler, which the case checks the button stops
      <div onClick={row}>
        <Button onClick={(event: MouseEvent<HTMLElement>) => event.stopPropagation()}>Save</Button>
      </div>,
    );
    fireEvent.click(btn());
    expect(row).not.toHaveBeenCalled();
  });
});
