// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: `back` and `window-blur` are no reasons of ours, so they and the sheet test are left out.

import { createElement as h } from 'react';

import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { dialog } from '../../primitives/dialog/dialogPrimitive';
import { popover } from '../../primitives/popover/popoverPrimitive';
import * as Dialog from '../../react/parts/dialog/Dialog';
import * as Popover from '../../react/parts/popover/Popover';
import { mount } from '../../testing/mount';
import { query } from '../../tests/dom';
import { createDismissal, type DismissAttemptDetails, type DismissOptions } from './dismissal';

describe('createDismissal', () => {
  it('allows every close while dismissible', () => {
    const { allows } = createDismissal(() => ({}));
    for (const reason of [
      'escape-key',
      'outside-press',
      'focus-out',
      'imperative',
      'close-press',
    ]) {
      expect(allows(reason)).toBe(true);
    }
  });

  it('refuses dismissals, and reports only the ones made on purpose', () => {
    const attempts: string[] = [];
    const { allows } = createDismissal(() => ({
      dismissible: false,
      onDismissAttempt: ({ reason }) => attempts.push(reason),
    }));
    // Ours: `imperative` is an agent's close, or the app's `dismiss()` (R356).
    for (const reason of ['escape-key', 'outside-press', 'imperative']) {
      expect(allows(reason)).toBe(false);
    }
    expect(allows('focus-out')).toBe(false);
    expect(attempts).toEqual(['escape-key', 'outside-press', 'imperative']);
  });

  it('never refuses triggers, Close parts or the controller', () => {
    const { allows } = createDismissal(() => ({ dismissible: false }));
    // Ours: without `imperative`, which only `dismiss()` asks about: `setOpen` never does (R356).
    for (const reason of ['trigger-press', 'close-press', 'item-press', 'parent-close']) {
      expect(allows(reason)).toBe(true);
    }
  });

  // Ours: without upstream's `refused` rule, which only its sheet uses.
  it('a refusal rule refuses closes beyond dismissible, telling the app only of attempts', () => {
    const attempts: string[] = [];
    const { allows } = createDismissal(
      () => ({ onDismissAttempt: ({ reason }) => attempts.push(reason) }),
      {
        refusal: reason =>
          reason === 'outside-press' ? 'attempt' : reason === 'close-press' ? 'silent' : undefined,
      },
    );
    expect(allows('outside-press')).toBe(false);
    expect(allows('close-press')).toBe(false);
    expect(allows('escape-key')).toBe(true);
    expect(attempts).toEqual(['outside-press']);
  });

  it('reports no attempt for a reason no one picks on purpose, whatever the rule says', () => {
    const attempts: string[] = [];
    const { allows } = createDismissal(
      () => ({ onDismissAttempt: ({ reason }) => attempts.push(reason) }),
      { refusal: () => 'attempt' },
    );
    expect(allows('trigger-press')).toBe(false);
    expect(allows('focus-out')).toBe(false);
    expect(allows('swipe')).toBe(false);
    expect(attempts).toEqual(['swipe']);
  });

  it('without a verdict from its rule, dismissible decides', () => {
    const { allows } = createDismissal(() => ({ dismissible: false }), {
      refusal: () => undefined,
    });
    expect(allows('escape-key')).toBe(false);
    expect(allows('trigger-press')).toBe(true);
  });
});

// Ours: popover and dialog only, mounted, so a real key and press replace upstream's `setOpen`
// calls with a reason.
type Options = DismissOptions & {
  closeOnEscape?: boolean;
  onOpenChange?: (open: boolean, details: { reason: string }) => void;
};
const markup = (positioned: string) =>
  `<root><trigger>Open</trigger>${positioned}</root><button data-testid="outside">Outside</button>`;
const layers = [
  [
    'popover',
    (options: Options) =>
      mount(
        popover,
        { defaultOpen: true, ...options },
        markup(
          '<positioner><content aria-label="Filters"><button>In</button></content></positioner>',
        ),
      ),
  ],
  [
    'dialog',
    (options: Options) =>
      mount(
        dialog,
        // Non-modal, so focus can leave it.
        { defaultOpen: true, modal: false, ...options },
        markup(
          '<positioner><content aria-label="Edit rule"><button>In</button></content></positioner>',
        ),
      ),
  ],
] as const;

describe.each(layers)('%s dismissible', (_, create) => {
  let view: ReturnType<typeof create>;
  afterEach(() => view.unmount());
  const outside = () => {
    const el = query(view.container, '[data-testid="outside"]', HTMLElement);
    // `mount` gives every part a box at the page's corner, so a press there lands in the content.
    el.getBoundingClientRect = () => new DOMRect(500, 500, 10, 10);
    return el;
  };
  const frames = () => new Promise(resolve => setTimeout(resolve, 50));
  // A non-modal dialog takes Escape only while focus is inside it (UI SDK 139307b4).
  const focusIn = () => view.part('content')?.querySelector('button')?.focus();

  it('false keeps it open on Escape and an outside press, and reports each try', async () => {
    const attempts: DismissAttemptDetails[] = [];
    const changes: string[] = [];
    view = create({
      dismissible: false,
      onDismissAttempt: details => attempts.push(details),
      onOpenChange: (_open, { reason }) => changes.push(reason),
    });
    focusIn();
    await view.keys('Escape');
    await view.click(outside());
    await frames();
    expect(view.state.open).toBe(true);
    expect(attempts).toEqual([
      { reason: 'escape-key', source: 'keyboard', event: expect.any(KeyboardEvent) },
      { reason: 'outside-press', source: 'mouse', event: expect.any(MouseEvent) },
    ]);
    expect(changes).toEqual([]);
    view.api.setOpen(false);
    expect(view.state.open).toBe(false);
    expect(changes).toEqual(['imperative']);
  });

  it('left out, dismissals close it as before', async () => {
    view = create({});
    focusIn();
    await view.keys('Escape');
    expect(view.state.open).toBe(false);
  });

  it('focus leaving is refused without a word', async () => {
    const attempt = rs.fn();
    view = create({ dismissible: false, onDismissAttempt: attempt });
    await frames();
    outside().focus();
    await frames();
    expect(view.state.open).toBe(true);
    expect(attempt).not.toHaveBeenCalled();
    view.rerender({ dismissible: true });
    view.part('content')?.focus();
    await frames();
    outside().focus();
    await frames();
    expect(view.state.open).toBe(false);
  });

  it('closeOnEscape: false keeps the key and reports no attempt', async () => {
    const attempt = rs.fn();
    view = create({ dismissible: false, closeOnEscape: false, onDismissAttempt: attempt });
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    focusIn();
    view.part('content')?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(view.state.open).toBe(true);
    expect(attempt).not.toHaveBeenCalled();
  });

  // Ours (R356): `dismiss()` is what an agent's close calls.
  it('dismiss() closes as a person would, so dismissible: false refuses it', () => {
    const attempt = rs.fn();
    view = create({ dismissible: false, onDismissAttempt: attempt });
    const event = new MouseEvent('click');
    expect(view.api.dismiss(event)).toBe(false);
    expect(attempt).toHaveBeenCalledWith({
      reason: 'imperative',
      source: 'programmatic',
      event,
    });
    view.rerender({ dismissible: true });
    expect(view.api.dismiss(event)).toBe(true);
    expect(view.state.open).toBe(false);
    // Closed, there is nothing to dismiss, so no attempt.
    view.rerender({ dismissible: false });
    view.api.dismiss();
    expect(attempt).toHaveBeenCalledTimes(1);
  });
});

// Ours: React parts, whose context tells a layer its parent.
const child = { 'data-testid': 'child', 'aria-label': 'Child' };
it.each([
  [
    'popover',
    (attempt: () => void) =>
      h(
        Popover.Root,
        { defaultOpen: true, dismissible: false, onDismissAttempt: attempt },
        h(Popover.Positioner, null, h(Popover.Content, child)),
      ),
  ],
  [
    'dialog',
    (attempt: () => void) =>
      h(
        Dialog.Root,
        { defaultOpen: true, dismissible: false, onDismissAttempt: attempt },
        h(Dialog.Positioner, null, h(Dialog.Content, child)),
      ),
  ],
] as const)("a parent's close is never refused (%s)", async (_, nested) => {
  const attempt = rs.fn();
  render(
    h(
      Popover.Root,
      { defaultOpen: true },
      h(
        Popover.Positioner,
        null,
        h(
          Popover.Content,
          { 'aria-label': 'Parent' },
          h(Popover.Close, { 'data-testid': 'close' }, 'Close'),
          nested(attempt),
        ),
      ),
    ),
  );
  expect(screen.getByTestId('child')).toHaveAttribute('data-state', 'open');
  fireEvent.click(screen.getByTestId('close'));
  await act(async () => undefined);
  expect(screen.queryByTestId('child')).toBeNull();
  expect(attempt).not.toHaveBeenCalled();
  cleanup();
});
