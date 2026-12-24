import { createRef } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';

import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { mockReducedMotion } from '../../testUtils/mockReducedMotion';
import { Marquee, MarqueeContent, MarqueeItem, MarqueeToggle, type MarqueeProps } from './index';

const animation = { currentTime: 0, pause: rs.fn(), play: rs.fn(), cancel: rs.fn() };
const animate = rs.fn(() => animation);
let width = 100;
let period = 200;
let resizes: Array<() => void> = [];
const disconnect = rs.fn();
beforeEach(() => {
  width = 100;
  period = 200;
  resizes = [];
  animation.currentTime = 0;
  Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
  rs.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.previousElementSibling ? period : 0;
  });
  rs.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width);
  rs.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resizes.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect = disconnect;
    },
  );
  rs.stubGlobal(
    'PointerEvent',
    class extends MouseEvent {
      pointerType: string;
      constructor(type: string, options: PointerEventInit = {}) {
        super(type, options);
        this.pointerType = options.pointerType ?? '';
      }
    },
  );
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(Element.prototype, 'animate');
  rs.restoreAllMocks();
  rs.unstubAllGlobals();
  rs.clearAllMocks();
});

describe('Marquee', () => {
  it('uses period divided by speed and duplicates only inert hidden lists', () => {
    render(
      <Marquee aria-label='Integrations' speed={50} data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    expect(screen.getByRole('group', { name: 'Integrations' })).toBe(screen.getByTestId('m'));
    expect(animate).toHaveBeenCalledWith(
      [{ translate: '0' }, { translate: '-200px' }],
      expect.objectContaining({
        duration: 4000,
        iterations: Infinity,
        easing: 'linear',
        direction: 'normal',
      }),
    );
    expect(screen.getAllByRole('list')).toHaveLength(1);
    const lists = screen.getAllByRole('list', { hidden: true });
    expect(lists).toHaveLength(2);
    expect(lists[1]).toHaveAttribute('inert');
    expect(lists[1]).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getAllByTestId('m--item')).toHaveLength(1);
  });
  it('clamps the copy count and preserves progress on resize and speed changes', () => {
    width = 500;
    const { rerender } = render(
      <Marquee aria-label='Integrations' data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    expect(screen.getAllByRole('list', { hidden: true })).toHaveLength(4);
    animation.currentTime = 1250;
    period = 400;
    width = 20000;
    act(() => resizes.forEach(resize => resize()));
    expect(animation.currentTime).toBe(2500);
    expect(screen.getAllByRole('list', { hidden: true })).toHaveLength(32);
    rerender(
      <Marquee aria-label='Integrations' speed={80} data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    expect(animation.currentTime).toBe(1250);
    expect(animation.cancel).toHaveBeenCalled();
  });
  it('runs in reverse and pauses for mouse or pen but not touch', () => {
    const enter = rs.fn();
    render(
      <Marquee aria-label='Integrations' reverse data-testid='m'>
        <MarqueeContent onPointerEnter={enter}>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    expect(animate).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ direction: 'reverse' }),
    );
    const viewport = screen.getByTestId('m--content');
    fireEvent.pointerEnter(viewport, { pointerType: 'touch' });
    expect(screen.getByTestId('m')).not.toHaveAttribute('data-stopped');
    fireEvent.pointerEnter(viewport, { pointerType: 'mouse' });
    expect(animation.pause).toHaveBeenCalled();
    expect(screen.getByTestId('m')).toHaveAttribute('data-stopped');
    fireEvent.pointerLeave(viewport, { pointerType: 'mouse' });
    expect(animation.play).toHaveBeenCalled();
    fireEvent.pointerEnter(viewport, { pointerType: 'pen' });
    expect(screen.getByTestId('m')).toHaveAttribute('data-stopped');
    expect(enter).toHaveBeenCalledTimes(3);
  });
  it('can disable hover pause and composes cancelled clicks', () => {
    render(
      <Marquee aria-label='Integrations' pauseOnHover={false} data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle onClick={event => event.preventDefault()} />
      </Marquee>,
    );
    fireEvent.pointerEnter(screen.getByTestId('m--content'), { pointerType: 'mouse' });
    fireEvent.click(screen.getByTestId('m--toggle'));
    expect(screen.getByTestId('m')).not.toHaveAttribute('data-stopped');
  });
  it('supports controlled pause requests', () => {
    const change = rs.fn();
    render(
      <Marquee aria-label='Integrations' paused onPausedChange={change} data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(change).toHaveBeenCalledWith(false);
    expect(screen.getByTestId('m')).toHaveAttribute('data-paused');
  });
  it('keeps a user pause after hover leaves and changes the toggle name', () => {
    render(
      <Marquee aria-label='Integrations' defaultPaused data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    fireEvent.pointerLeave(screen.getByTestId('m--content'), { pointerType: 'mouse' });
    expect(screen.getByTestId('m')).toHaveAttribute('data-stopped');
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByRole('button', { name: 'Pause' })).not.toHaveAttribute('aria-pressed');
    expect(screen.getByTestId('m')).not.toHaveAttribute('data-paused');
  });
  it.each([0, -10, Infinity, NaN])('stops for an invalid speed %s', speed => {
    render(
      <Marquee aria-label='Integrations' speed={speed} data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    expect(screen.getByTestId('m')).toHaveAttribute('data-stopped');
    expect(animate).not.toHaveBeenCalled();
  });
  it('uses one scrollable list without animation or toggle under reduced motion', () => {
    mockReducedMotion(true);
    render(
      <Marquee aria-label='Integrations' data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    expect(screen.getByTestId('m')).toHaveAttribute('data-static');
    expect(screen.getAllByRole('list', { hidden: true })).toHaveLength(1);
    expect(screen.queryByRole('button')).toBeNull();
    expect(animate).not.toHaveBeenCalled();
    expect(screen.getByTestId('m--content')).toHaveAttribute('tabindex', '0');
    expect(screen.getByTestId('m--content')).not.toHaveClass('scroll-fade-always');
  });
  it('falls back to static content without Web Animations', () => {
    Reflect.deleteProperty(Element.prototype, 'animate');
    render(
      <Marquee aria-label='Integrations' data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    expect(screen.getByTestId('m')).toHaveAttribute('data-static');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('does not add a tab stop inside reduced-motion decoration', () => {
    mockReducedMotion(true);
    render(
      <Marquee aria-hidden data-testid='m'>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
      </Marquee>,
    );
    expect(screen.getByTestId('m--content')).not.toHaveAttribute('tabindex');
  });
  it('pauses and reveals keyboard focus while preserving consumer focus handlers', () => {
    const focus = rs.fn();
    render(
      <Marquee aria-label='Integrations' data-testid='m'>
        <MarqueeContent onFocus={focus}>
          <MarqueeItem>
            <a href='#cloud' data-testid='link'>
              Cloud
            </a>
          </MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle />
      </Marquee>,
    );
    const link = within(screen.getByTestId('m--list')).getByTestId('link');
    rs.spyOn(link, 'matches').mockReturnValue(true);
    rs.spyOn(link, 'getBoundingClientRect').mockReturnValue(new DOMRect(150, 0, 30, 20));
    rs.spyOn(screen.getByTestId('m--content'), 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 100, 30),
    );
    fireEvent.focus(link);
    expect(animation.currentTime).toBe(2000);
    expect(screen.getByTestId('m--content')).toHaveAttribute('data-focused');
    expect(focus).toHaveBeenCalled();
    fireEvent.blur(link);
    expect(screen.getByTestId('m--content')).not.toHaveAttribute('data-focused');
  });
  it('forwards refs and overrides, with explicit ids repeated only as documented', () => {
    const root = createRef<HTMLDivElement>();
    const content = createRef<HTMLDivElement>();
    const toggle = createRef<HTMLButtonElement>();
    render(
      <Marquee ref={root} aria-label='Integrations' data-testid='m'>
        <MarqueeContent ref={content} data-testid='viewport'>
          <MarqueeItem data-testid='explicit'>Cloud</MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle ref={toggle} />
      </Marquee>,
    );
    expect(root.current).toBe(screen.getByTestId('m'));
    expect(content.current).toBe(screen.getByTestId('viewport'));
    expect(toggle.current).toBe(screen.getByTestId('m--toggle'));
    expect(screen.getAllByTestId('explicit')).toHaveLength(2);
  });
  it('emits no derived ids without a root id and supports decoration', () => {
    const { container } = render(
      <Marquee aria-hidden>
        <MarqueeContent>
          <MarqueeItem>Cloud</MarqueeItem>
        </MarqueeContent>
      </Marquee>,
    );
    expect(container.querySelector('[data-testid]')).toBeNull();
    expect(screen.queryByRole('group')).toBeNull();
  });
  it('forwards opaque analytics and click callbacks to real targets across toggles', () => {
    const capture = captureAnalyticsClicks();
    const click = rs.fn();
    const payload = '{ "surface": "logos" }';
    render(
      <Marquee aria-label='Integrations' data-testid='m' data-analytics-id='root'>
        <MarqueeContent data-analytics-id='viewport'>
          <MarqueeItem>
            <a href='#cloud' data-analytics-id='link'>
              Cloud
            </a>
          </MarqueeItem>
        </MarqueeContent>
        <MarqueeToggle onClick={click} data-analytics-id='toggle' data-analytics-props={payload} />
      </Marquee>,
    );
    fireEvent.click(screen.getByRole('link'));
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('button'));
    expect(capture).toHaveBeenCalledWith('link');
    expect(capture).toHaveBeenCalledWith('toggle');
    expect(click).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button')).toHaveAttribute('data-analytics-props', payload);
    expect(screen.getByTestId('m')).toHaveAttribute('data-analytics-id', 'root');
    expect(screen.getByTestId('m--content')).toHaveAttribute('data-analytics-id', 'viewport');
  });
});

const decorative: MarqueeProps = { 'aria-hidden': true };
// @ts-expect-error A visible marquee requires an accessible name.
const unnamed: MarqueeProps = {};
it('requires a name or an explicitly decorative root', () => {
  expect(decorative).toEqual({ 'aria-hidden': true });
  expect(unnamed).toEqual({});
});
