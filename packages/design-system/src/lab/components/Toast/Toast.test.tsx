// components/Toast has no unit tests. Toast.e2e.ts and ToastTheme.e2e.ts are ported here by test id
// (jsdom: colors as class assertions, the stacking as `elementFromPoint`-free inert and z checks),
// plus the R158 store and timer rules, the O-fixes, types, exports, stories and look parity.

import { type ComponentProps, StrictMode, useState } from 'react';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { REMOVE_DELAY } from '@wallarm-org/behaviors';
import { ToastAction } from '@wallarm-org/behaviors/react';

import { Button } from '../../../components/Button';
import { Toaster as DsToaster, toaster as dsToaster } from '../../../components/Toast';
import * as DsStories from '../../../components/Toast/Toast.stories';
import type { ToastActions as DsToastActions } from '../../../components/Toast/ToastActions';
import { Activity } from '../../../icons';
import { lookParity } from '../../testing/lookParity';
import type { Equals } from '../../testing/typeEquals';
import { Dialog, DialogBody, DialogContent, DialogTrigger } from '../Dialog';
import { Drawer, DrawerBody, DrawerContent, DrawerTrigger } from '../Drawer';
import type {
  ToastActionsProps,
  ToasterApi,
  ToasterProps,
  ToastOptions,
  ToastType,
  ToastUpdateOptions,
  ToastVariant,
} from './index';
import * as LabIndex from './index';
import { ToastActions, Toaster, toaster, useToast } from './index';
import * as LabStories from './Toast.stories';
import { REGION_CLASSES } from './Toaster';

const STATIC = Number.MAX_SAFE_INTEGER;
const frame = () => act(() => new Promise(resolve => requestAnimationFrame(resolve)));
const byId = (id: string) => screen.queryByTestId(id);

// A CSS animation as jsdom has none, at a time in ms that the test moves.
class FakeAnimation extends EventTarget implements Animation {
  id = '';
  currentTime = 0;
  overallProgress: number | null = null;
  effect: AnimationEffect | null = null;
  pending = false;
  playState: AnimationPlayState = 'running';
  playbackRate = 1;
  replaceState: AnimationReplaceState = 'active';
  startTime: CSSNumberish | null = null;
  timeline: AnimationTimeline | null = null;
  oncancel = null;
  onfinish = null;
  onremove = null;
  readonly ready: Promise<Animation> = Promise.resolve(this);
  readonly finished: Promise<Animation> = Promise.resolve(this);
  cancel = () => undefined;
  commitStyles = () => undefined;
  finish = () => undefined;
  pause = () => undefined;
  persist = () => undefined;
  play = () => undefined;
  reverse = () => undefined;
  updatePlaybackRate = () => undefined;
}
class FakeCssAnimation extends FakeAnimation implements CSSAnimation {
  constructor(readonly animationName: string) {
    super();
  }
}
const create = (options: ToastOptions) => {
  let id = '';
  act(() => {
    id = toaster.create(options);
  });
  return id;
};
const advance = (ms: number) => act(() => rs.advanceTimersByTime(ms));

// The lab store is the realm's: empty it after every test, on the clock that test ran on (a
// closing toast leaves on the timer it was dismissed with).
afterEach(async () => {
  cleanup();
  toaster.dismiss();
  if (rs.isFakeTimers()) rs.advanceTimersByTime(REMOVE_DELAY);
  else await new Promise(resolve => setTimeout(resolve, REMOVE_DELAY));
  dsToaster.remove();
  rs.useRealTimers();
});

describe('Toast.e2e.ts, by test id', () => {
  beforeEach(() => {
    rs.useFakeTimers();
  });

  const TYPES: [ToastType, string | null][] = [
    ['success', 'text-component-toast-ic-success'],
    ['error', 'text-component-toast-ic-destructive'],
    ['warning', 'text-component-toast-ic-warning'],
    ['info', 'text-component-toast-ic-info'],
    ['loading', null],
    ['default', null],
  ];

  it.each(TYPES)('View: a static %s toast renders and closes via Close', (type, iconClass) => {
    render(<Toaster />);
    create({ id: 't', title: 'Title', description: 'Text', type, duration: STATIC });
    expect(byId('t')).toHaveAttribute('data-type', type);
    if (type === 'default') expect(byId('t--icon')).toBeNull();
    else if (iconClass) expect(byId('t--icon')?.querySelector('svg')).toHaveClass(iconClass);
    else expect(byId('t--icon')?.querySelector('svg')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(byId('t')).toHaveAttribute('data-state', 'closed');
    advance(REMOVE_DELAY);
    expect(byId('t')).toBeNull();
  });

  it('Update: loading → success swaps the icon and mounts the progress bar', () => {
    render(<Toaster />);
    create({ id: 't', title: 'Loading', description: 'Loading ...', type: 'loading' });
    expect(byId('t')?.querySelector('.bg-states-primary-alt-default-alt')).toBeNull();
    act(() => {
      // A finite duration: the bar runs out with the timer (a toast that persists gets none).
      toaster.update('t', { title: 'Success', type: 'success', duration: 4000 });
    });
    expect(byId('t')).toHaveAttribute('data-type', 'success');
    expect(byId('t--title')).toHaveTextContent('Success');
    expect(byId('t--icon')?.querySelector('svg')).toHaveClass('text-component-toast-ic-success');
    expect(byId('t')?.querySelector('.bg-states-primary-alt-default-alt')).not.toBeNull();
  });

  it('Description keeps extended: simple with a description shows it; without, none', () => {
    render(<Toaster />);
    create({ id: 'a', title: 'A', description: 'Reason', variant: 'simple', duration: STATIC });
    expect(byId('a--description')).toHaveTextContent('Reason');
    expect(byId('a')).toHaveClass('flex-col');
    create({ id: 'b', title: 'B', variant: 'simple', duration: STATIC });
    expect(byId('b--description')).toBeNull();
    expect(byId('b')).toHaveClass('flex-row');
  });

  it.each([
    ['simple', ['Undo']],
    ['simple', ['View', 'Dismiss']],
    ['extended', ['Action']],
    ['extended', ['View', 'Download']],
  ] as const)('%s with actions %j: the buttons are enabled', (variant, names) => {
    render(<Toaster />);
    create({
      id: 't',
      title: 'With actions',
      variant,
      duration: STATIC,
      actions: (
        <ToastActions>
          {names.map(name => (
            <Button key={name}>{name}</Button>
          ))}
        </ToastActions>
      ),
    });
    expect(byId('t--actions')).toHaveClass('flex', 'items-center', 'gap-4');
    for (const name of names) expect(screen.getByRole('button', { name })).toBeEnabled();
  });

  it('a DS Button in ToastActions opts into the behaviors ToastAction: pending, then dismissed', async () => {
    let finish: () => void = () => undefined;
    const handleUndo = () => new Promise<void>(resolve => (finish = resolve));
    render(<Toaster />);
    create({
      id: 't',
      title: 'Rule deleted',
      duration: 4000,
      actions: (
        <ToastActions>
          <ToastAction asChild onAction={handleUndo}>
            <Button data-testid='undo'>Undo</Button>
          </ToastAction>
        </ToastActions>
      ),
    });
    const undo = screen.getByTestId('undo');
    expect(byId('t--actions')).toContainElement(undo);
    fireEvent.click(undo);
    expect(undo).toHaveAttribute('aria-busy', 'true');
    expect(undo).toHaveAttribute('data-pending', '');
    expect(byId('t')).toHaveAttribute('data-paused', '');
    // The pending action holds the timer past the toast's duration.
    advance(5000);
    expect(byId('t')).toHaveAttribute('data-state', 'open');
    await act(async () => finish());
    expect(byId('t')).toHaveAttribute('data-state', 'closed');
  });

  it('Long text clamps: title 1 line simple, 2 extended; description 4', () => {
    render(<Toaster />);
    create({ id: 's', title: 'long '.repeat(40), variant: 'simple', duration: STATIC });
    create({ id: 'e', title: 'long', description: 'long '.repeat(80), duration: STATIC });
    expect(byId('s--title')).toHaveClass('line-clamp-1');
    expect(byId('e--title')).toHaveClass('line-clamp-2');
    expect(byId('e--description')).toHaveClass('line-clamp-4');
  });

  it('Custom icon: own color kept, no color takes the type color, size lg (O10 substring test)', () => {
    render(<Toaster />);
    create({
      id: 'own',
      type: 'success',
      duration: STATIC,
      // oxlint-disable-next-line better-tailwindcss/no-restricted-classes -- a color no toast type uses, to tell the icon's own color from the type's (as the DS CustomIcon story)
      icon: <Activity data-testid='own-svg' size='lg' className='text-purple-500' />,
    });
    create({
      id: 'bare',
      type: 'info',
      duration: STATIC,
      icon: <Activity data-testid='bare-svg' />,
    });
    create({
      id: 'sized',
      type: 'info',
      duration: STATIC,
      icon: <Activity data-testid='sized-svg' className='text-sm' />,
    });
    expect(byId('own-svg')).toHaveClass('text-purple-500');
    expect(byId('own-svg')).not.toHaveClass('text-component-toast-ic-success');
    expect(byId('bare-svg')).toHaveClass('text-component-toast-ic-info', 'icon-lg');
    // O10, copied: `text-sm` reads as a color, so no type color is added.
    expect(byId('sized-svg')).not.toHaveClass('text-component-toast-ic-info');
  });

  it('Close button, keyboard: focus it, Enter dismisses', async () => {
    // Real timers: user-event's act wrapper waits on a real setTimeout.
    rs.useRealTimers();
    const user = userEvent.setup();
    render(<Toaster />);
    create({ id: 't', title: 'T', type: 'success', duration: STATIC });
    act(() => byId('t--close')?.focus());
    expect(byId('t--close')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(toaster.isVisible('t')).toBe(false);
    await act(() => new Promise(resolve => setTimeout(resolve, REMOVE_DELAY)));
    expect(byId('t')).toBeNull();
  });

  it('Non-closable: no buttons, and Escape does not dismiss it (O4)', () => {
    render(<Toaster />);
    create({ id: 't', title: 'T', description: 'D', closable: false, duration: STATIC });
    expect(byId('t')?.querySelectorAll('button')).toHaveLength(0);
    fireEvent.keyDown(screen.getByTestId('t'), { key: 'Escape' });
    expect(toaster.isVisible('t')).toBe(true);
  });

  it('Escape on a focused closable toast dismisses it', () => {
    render(<Toaster />);
    create({ id: 't', title: 'T', duration: STATIC });
    fireEvent.keyDown(screen.getByTestId('t'), { key: 'Escape' });
    expect(toaster.isVisible('t')).toBe(false);
  });

  it('testids: {id}--icon, --title, --description, --actions, --close', () => {
    render(<Toaster />);
    create({
      id: 'custom-icon-info',
      title: 'T',
      description: 'D',
      duration: STATIC,
      actions: <ToastActions>x</ToastActions>,
    });
    for (const slot of ['icon', 'title', 'description', 'actions', 'close']) {
      expect(byId(`custom-icon-info--${slot}`)).not.toBeNull();
    }
  });
});

describe('Toast.e2e.ts Interactions: nested overlays (M4)', () => {
  it('a toast fired inside a lab Drawer and a nested lab Dialog is not inert, and its Close keeps the Drawer open', async () => {
    const user = userEvent.setup();
    const fire = () => toaster.create({ id: 'saved', title: 'Saved', duration: STATIC });
    render(
      <>
        <Toaster />
        <Drawer data-testid='overlay-drawer'>
          <DrawerTrigger asChild>
            <Button>Open drawer</Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerBody>
              <Button onClick={fire}>Show toast from drawer</Button>
              <Dialog data-testid='overlay-dialog'>
                <DialogTrigger asChild>
                  <Button>Open nested dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogBody>
                    <Button onClick={fire}>Show toast from nested dialog</Button>
                  </DialogBody>
                </DialogContent>
              </Dialog>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    await frame();
    await user.click(screen.getByRole('button', { name: 'Show toast from drawer' }));
    expect(byId('saved')?.closest('[inert]')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Open nested dialog' }));
    await frame();
    await user.click(screen.getByRole('button', { name: 'Show toast from nested dialog' }));
    expect(byId('saved')?.closest('[inert]')).toBeNull();
    // The region sits on the toast tier above every panel.
    expect(screen.getByRole('region', { name: 'Notifications' })).toHaveClass(
      '!z-(--toast-z-index)',
    );
    await user.click(screen.getByTestId('saved--close'));
    expect(toaster.isVisible('saved')).toBe(false);
    expect(byId('overlay-drawer--content')).toHaveAttribute('data-state', 'open');
    expect(byId('overlay-dialog--content')).toHaveAttribute('data-state', 'open');
  });
});

describe('ToastTheme.e2e.ts, as classes', () => {
  it('a default or loading custom icon gets no color class (follows the toast foreground)', () => {
    render(<Toaster />);
    for (const type of ['default', 'loading'] as const) {
      create({
        id: `custom-icon-${type}`,
        type,
        duration: STATIC,
        icon: <Activity data-testid={`custom-icon-${type}-svg`} />,
      });
    }
    for (const type of ['default', 'loading']) {
      expect(byId(`custom-icon-${type}-svg`)?.getAttribute('class')).not.toMatch(/text-/);
      expect(byId(`custom-icon-${type}`)).toHaveClass('text-text-primary-alt');
    }
  });

  it('info gets the info status color; an own color wins', () => {
    render(<Toaster />);
    create({
      id: 'custom-icon-info',
      type: 'info',
      duration: STATIC,
      icon: <Activity data-testid='custom-icon-info-svg' />,
    });
    create({
      id: 'custom-icon-own-color',
      type: 'success',
      duration: STATIC,
      // oxlint-disable-next-line better-tailwindcss/no-restricted-classes -- a color no toast type uses, to tell the icon's own color from the type's (as the DS CustomIcon story)
      icon: <Activity data-testid='custom-icon-own-color-svg' className='text-purple-500' />,
    });
    expect(byId('custom-icon-info-svg')).toHaveClass('text-component-toast-ic-info');
    expect(byId('custom-icon-own-color-svg')?.getAttribute('class')).toMatch(
      /^icon-lg text-purple-500$/,
    );
  });
});

describe('durations and the store (R158)', () => {
  beforeEach(() => {
    rs.useFakeTimers();
  });

  it.each([
    ['simple', {}, 5000],
    ['extended (variant)', { variant: 'extended' }, 10000],
    ['extended (description)', { description: 'D' }, 10000],
    ['an explicit duration', { duration: 1234 }, 1234],
  ] as const)('%s closes after %#', (_name, options, ms) => {
    render(<Toaster />);
    create({ id: 't', title: 'T', ...options });
    advance(ms - 1);
    expect(toaster.isVisible('t')).toBe(true);
    advance(1);
    expect(toaster.isVisible('t')).toBe(false);
  });

  it.each([
    ['MAX_SAFE_INTEGER', { duration: Number.MAX_SAFE_INTEGER }],
    ['Infinity', { duration: Infinity }],
    ['loading', { type: 'loading' }],
  ] as const)('%s persists', (_name, options) => {
    render(<Toaster />);
    create({ id: 't', title: 'T', ...options });
    advance(10 * 60_000);
    expect(toaster.isVisible('t')).toBe(true);
  });

  it('loading, then update with a present undefined duration: the success default, 2000 ms', () => {
    render(<Toaster />);
    create({ id: 't', title: 'Loading', type: 'loading', variant: 'extended' });
    advance(60_000);
    act(() => {
      toaster.update('t', { type: 'success', duration: undefined });
    });
    advance(1999);
    expect(toaster.isVisible('t')).toBe(true);
    advance(1);
    expect(toaster.isVisible('t')).toBe(false);
  });

  it('an update with no duration key keeps the stored duration and its running timer', () => {
    render(<Toaster />);
    create({ id: 't', title: 'T', duration: 3000 });
    advance(1000);
    act(() => {
      toaster.update('t', { title: 'Renamed' });
    });
    expect(byId('t--title')).toHaveTextContent('Renamed');
    advance(1999);
    expect(toaster.isVisible('t')).toBe(true);
    advance(1);
    expect(toaster.isVisible('t')).toBe(false);
  });

  it('create with a showing id updates it in place and does not restart its timer', () => {
    render(<Toaster />);
    create({ id: 'copied', title: 'Copied' });
    advance(4000);
    create({ id: 'copied', title: 'Copied' });
    expect(screen.getAllByText('Copied')).toHaveLength(1);
    advance(1000);
    expect(toaster.isVisible('copied')).toBe(false);
  });

  it('type omitted or explicitly undefined is info, with the Info icon (O5)', () => {
    render(<Toaster />);
    create({ id: 'a', title: 'A', duration: STATIC });
    create({ id: 'b', title: 'B', type: undefined, duration: STATIC });
    for (const id of ['a', 'b']) {
      expect(byId(id)).toHaveAttribute('data-type', 'info');
      expect(byId(`${id}--icon`)?.querySelector('svg')).toHaveClass('text-component-toast-ic-info');
    }
  });

  it('update after removal recreates the toast (O7, copied)', () => {
    render(<Toaster />);
    create({ id: 't', title: 'T', duration: STATIC });
    act(() => toaster.dismiss('t'));
    advance(REMOVE_DELAY);
    expect(byId('t')).toBeNull();
    act(() => {
      toaster.update('t', { title: 'Back' });
    });
    expect(byId('t--title')).toHaveTextContent('Back');
    expect(byId('t')).toHaveAttribute('data-type', 'info');
  });

  it('create or update during the exit window shows a fresh toast with the defaults (Zag remove)', () => {
    render(<Toaster />);
    create({ id: 'x', title: 'X', type: 'error', duration: STATIC });
    act(() => toaster.dismiss('x'));
    create({ id: 'x', title: 'Again' });
    advance(REMOVE_DELAY + 100);
    expect(toaster.isVisible('x')).toBe(true);
    expect(byId('x--title')).toHaveTextContent('Again');
    expect(byId('x')).toHaveAttribute('data-type', 'info');
    act(() => toaster.dismiss('x'));
    act(() => {
      toaster.update('x', { title: 'Back' });
    });
    advance(REMOVE_DELAY);
    expect(toaster.isVisible('x')).toBe(true);
    expect(byId('x--title')).toHaveTextContent('Back');
    // The update starts fresh: no title-only merge into the closed record, and the info default.
    expect(byId('x')).toHaveAttribute('data-type', 'info');
  });

  it('update keeps the merged options: a title-only update keeps the description and type', () => {
    render(<Toaster />);
    create({ id: 't', title: 'T', description: 'D', type: 'error', duration: STATIC });
    act(() => {
      toaster.update('t', { title: 'T2' });
    });
    expect(byId('t--description')).toHaveTextContent('D');
    expect(byId('t')).toHaveAttribute('data-type', 'error');
  });

  it('dismiss() with no id closes every toast; isVisible follows', () => {
    render(<Toaster />);
    create({ id: 'a', duration: STATIC });
    create({ id: 'b', duration: STATIC });
    expect(toaster.isVisible('a')).toBe(true);
    act(() => toaster.dismiss());
    expect(toaster.isVisible('a')).toBe(false);
    expect(toaster.isVisible('b')).toBe(false);
  });

  it('a fourth toast waits hidden with its timer stopped, and shows as the front one closes (O6)', () => {
    render(<Toaster />);
    create({ id: 'first', title: '1', duration: 1000 });
    for (const id of ['a', 'b', 'c']) create({ id, title: id, duration: STATIC });
    expect(byId('first')?.style.visibility).toBe('hidden');
    expect(byId('first')?.style.getPropertyValue('--index')).toBe('3');
    advance(5000);
    expect(toaster.isVisible('first')).toBe(true);
    act(() => toaster.dismiss('c'));
    expect(byId('c')).toHaveAttribute('data-state', 'closed');
    expect(byId('first')?.style.visibility).toBe('');
  });

  it('the progress bar follows the kernel timer, freezes while paused and restarts with it (O8)', () => {
    // A CSS animation over --toast-duration that the part seeks to the timer; jsdom has none, so
    // one stub animation stands in, advanced with the clock while it isn't paused.
    const animation = new FakeCssAnimation('ds-timed-progress');
    Element.prototype.getAnimations = function (this: Element) {
      return this.parentElement?.dataset.testid === 't--progress' ? [animation] : [];
    };
    try {
      render(<Toaster />);
      create({ id: 't', title: 'T', duration: 4000 });
      const bar = () => byId('t--progress')?.querySelector<HTMLElement>('div') ?? null;
      const run = (ms: number) => {
        if (!bar()?.hasAttribute('data-paused')) animation.currentTime += ms;
        advance(ms);
      };
      expect(bar()).toHaveClass(
        'animate-[ds-timed-progress_var(--toast-duration)_linear_forwards]',
      );
      expect(bar()?.style.getPropertyValue('--toast-duration')).toBe('4000ms');
      run(1000);
      fireEvent.pointerEnter(screen.getByRole('region', { name: 'Notifications' }));
      expect(bar()).toHaveAttribute('data-paused', '');
      run(1000);
      expect(animation.currentTime).toBe(1000);
      fireEvent.pointerLeave(screen.getByRole('region', { name: 'Notifications' }));
      act(() => {
        toaster.update('t', { duration: 8000 });
      });
      expect(animation.currentTime).toBe(0);
      expect(bar()?.style.getPropertyValue('--toast-duration')).toBe('8000ms');
    } finally {
      Reflect.deleteProperty(Element.prototype, 'getAnimations');
    }
  });

  it('the toast is aria-labelledby its title and aria-describedby its description (O1)', () => {
    render(<Toaster />);
    create({ id: 't', title: 'Saved', description: 'All good', duration: STATIC });
    expect(screen.getByRole('status', { name: 'Saved' })).toBe(byId('t'));
    expect(byId('t')).toHaveAccessibleDescription('All good');
  });
});

describe('Toaster', () => {
  it('useToast() returns the toaster itself', () => {
    expect(useToast()).toBe(toaster);
  });

  it('a second Toaster renders nothing; it takes over when the first unmounts (O9)', () => {
    rs.useFakeTimers();
    function Two() {
      const [first, setFirst] = useState(true);
      return (
        <>
          {first && <Toaster data-testid='one' />}
          <Toaster data-testid='two' />
          <button type='button' onClick={() => setFirst(false)}>
            drop
          </button>
        </>
      );
    }
    render(
      <StrictMode>
        <Two />
      </StrictMode>,
    );
    create({ id: 't', title: 'Once', duration: STATIC });
    expect(screen.getAllByRole('region')).toHaveLength(1);
    expect(byId('one')).not.toBeNull();
    expect(screen.getAllByText('Once')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'drop' }));
    expect(byId('one')).toBeNull();
    expect(byId('two')).not.toBeNull();
    expect(screen.getAllByText('Once')).toHaveLength(1);
  });

  it('is a labelled polite region with the Alt+T hint (O3) and the DS class string', () => {
    render(<Toaster data-testid='toaster' />);
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(region).toBe(byId('toaster'));
    expect(region).toHaveAttribute('aria-keyshortcuts', 'Alt+T');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region.getAttribute('class')).toBe(REGION_CLASSES);
  });
});

describe('types and exports', () => {
  it('pins the API (R132)', () => {
    type Pins = [
      Equals<Parameters<ToasterApi['create']>, [options: ToastOptions]>,
      Equals<ReturnType<ToasterApi['create']>, string>,
      Equals<Parameters<ToasterApi['update']>, [id: string, options: ToastUpdateOptions]>,
      Equals<Parameters<ToasterApi['dismiss']>, [id?: string]>,
      Equals<Parameters<ToasterApi['isVisible']>, [id: string]>,
      // Row 3: remove, getCount, pause, resume, expand, collapse, promise, the typed shortcuts,
      // getVisibleToasts, isDismissed, subscribe, attrs and __arkToaster are gone.
      Equals<keyof ToasterApi, 'create' | 'update' | 'dismiss' | 'isVisible'>,
      Equals<typeof toaster, ToasterApi>,
      Equals<ReturnType<typeof useToast>, ToasterApi>,
      Equals<ToastType, 'success' | 'error' | 'warning' | 'info' | 'loading' | 'default'>,
      Equals<ToastVariant, 'simple' | 'extended'>,
      // Row 4: `priority` is gone.
      Equals<Extract<keyof ToastOptions, 'priority'>, never>,
      Equals<
        keyof ToastOptions,
        | 'id'
        | 'title'
        | 'description'
        | 'type'
        | 'variant'
        | 'icon'
        | 'actions'
        | 'closable'
        | 'duration'
      >,
      Equals<ToastUpdateOptions, Omit<ToastOptions, 'id'>>,
      Equals<ToasterProps, { 'data-testid'?: string }>,
      // DS ToastActions has no Props export: its props are the lab's.
      Equals<ToastActionsProps, ComponentProps<typeof DsToastActions>>,
    ];
    const checks: Pins = [
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ];
    expect(checks.every(Boolean)).toBe(true);
    // Row 8: the DS type names are gone from the index, which names every export: UseToastReturn
    // → ToasterApi, CreateToastOptions → ToastOptions, UpdateToastOptions → ToastUpdateOptions,
    // DismissToastOptions → dismiss(id?).
    const index = readFileSync(join(__dirname, 'index.ts'), 'utf8');
    for (const gone of [
      'UseToastReturn',
      'CreateToastOptions',
      'UpdateToastOptions',
      'DismissToastOptions',
    ]) {
      expect(index).not.toMatch(new RegExp(`\\b${gone}\\b`));
    }
  });

  it('exports exactly these values (row 5: no Toast renderer)', () => {
    expect(Object.keys(LabIndex).sort()).toEqual([
      'ToastActions',
      'Toaster',
      'toaster',
      'useToast',
    ]);
  });

  it('has one lab story per DS story', () => {
    expect(Object.keys(LabStories).sort()).toEqual(Object.keys(DsStories).sort());
  });
});

// ---- Look parity: each type simple and extended, and a collapsed stack of 3 ----

// The DS region class reads the lab token with the old selector. DS hides a toast behind three
// open ones with a class (`opacity-0 invisible`); the lab region does it with the same inline style.
const CLASS_ALIASES = {
  ...Object.fromEntries(
    REGION_CLASSES.split(' ').map(token => [
      token.replaceAll('[data-slot=toast]', '[data-scope=toast][data-part=root]'),
      token,
    ]),
  ),
  '[&_[data-scope=toast][data-part=root][data-state=open]~[data-scope=toast][data-part=root][data-state=open]~[data-scope=toast][data-part=root][data-state=open]~[data-scope=toast][data-part=root]]:opacity-0':
    '',
  '[&_[data-scope=toast][data-part=root][data-state=open]~[data-scope=toast][data-part=root][data-state=open]~[data-scope=toast][data-part=root][data-state=open]~[data-scope=toast][data-part=root]]:invisible':
    '',
};
const PARITY = {
  aliases: {
    'toast-group': 'toast-region',
    // DS titles, descriptions and the close are Ark tooltip triggers; the lab's are kernel toast
    // parts (O1 ids), drawn by the same Text / Button classes.
    'tooltip-trigger': 'toast-part',
    'toast-title': 'toast-part',
    'toast-description': 'toast-part',
    'toast-close': 'toast-part',
  },
  classAliases: CLASS_ALIASES,
  // What DS CSS reads on a toast besides data-state (the veils, the stack).
  extraAttrs: ['data-first', 'data-stack', 'data-type', 'data-paused', 'role', 'aria-live'],
};

const settle = async () => {
  await frame();
  await frame();
};

describe('look parity', () => {
  const specs: [string, ToastOptions[]][] = [
    ...(['success', 'error', 'warning', 'info', 'loading', 'default'] as const).flatMap(
      (type): [string, ToastOptions[]][] => [
        [`${type} simple`, [{ id: 't', title: 'Title', type, duration: STATIC }]],
        [
          `${type} extended`,
          [{ id: 't', title: 'Title', description: 'Text', type, duration: STATIC }],
        ],
      ],
    ),
    [
      'a collapsed stack of 3',
      ['a', 'b', 'c'].map(id => ({ id, title: id, type: 'success', duration: STATIC })),
    ],
  ];

  it.each(specs)('%s', async (_name, toasts) => {
    const prepareLab = async () => {
      await settle();
      act(() => {
        for (const options of toasts) toaster.create(options);
      });
      await settle();
    };
    const prepareDs = async () => {
      await settle();
      act(() => {
        for (const options of toasts) dsToaster.create(options);
      });
      await settle();
    };
    let side: 'lab' | 'ds' = 'lab';
    const prepare = () => (side === 'lab' ? prepareLab() : prepareDs());
    const lab = <Toaster />;
    const ds = <DsToaster />;
    const result = await lookParity(lab, ds, {
      ...PARITY,
      prepare: async () => {
        await prepare();
        side = 'ds';
      },
    });
    expect(result).toBe('');
  });
});
