import { afterEach, describe, expect, it, rs } from '@rstest/core';

import type { TourStepEffectArgs } from '../types';
import { beaconStepEffect } from './beaconStepEffect';

const observers: TestResizeObserver[] = [];

class TestResizeObserver implements ResizeObserver {
  observe = rs.fn();
  unobserve = rs.fn();
  disconnect = rs.fn();

  constructor(private readonly callback: ResizeObserverCallback) {
    observers.push(this);
  }

  resize() {
    this.callback([], this);
  }
}

const setup = (shape: 'rect' | 'circle' = 'rect') => {
  rs.stubGlobal('ResizeObserver', TestResizeObserver);
  const parent = document.createElement('div');
  const target = document.createElement('button');
  parent.appendChild(target);
  document.body.appendChild(parent);
  const rect = rs.spyOn(target, 'getBoundingClientRect');
  rect.mockReturnValue(new DOMRect(40, 60, 100, 30));
  const args: TourStepEffectArgs = {
    target: () => target,
    show: rs.fn(),
    next: rs.fn(),
    goto: rs.fn(),
    dismiss: rs.fn(),
    update: rs.fn(),
  };
  const cleanup = beaconStepEffect({ shape })(args);
  const beacon = document.body.lastElementChild;
  if (!(beacon instanceof HTMLElement) || beacon === parent) {
    throw new Error('Expected a beacon after the target');
  }
  const observer = observers.at(-1);
  if (!observer) throw new Error('Expected a ResizeObserver');
  return { target, parent, rect, args, cleanup, beacon, observer };
};

afterEach(() => {
  document.body.replaceChildren();
  observers.length = 0;
  rs.restoreAllMocks();
  rs.unstubAllGlobals();
});

describe('beaconStepEffect', () => {
  it('positions once and updates on target/ancestor resize without frame polling', () => {
    const raf = rs.spyOn(window, 'requestAnimationFrame');
    const { target, parent, rect, cleanup, beacon, observer } = setup();
    expect(beacon.style.top).toBe('52px');
    expect(beacon.style.left).toBe('32px');
    expect(beacon.style.width).toBe('116px');
    expect(beacon.style.height).toBe('46px');
    expect(observer.observe).toHaveBeenCalledWith(target);
    expect(observer.observe).toHaveBeenCalledWith(parent);
    rect.mockReturnValue(new DOMRect(50, 90, 120, 40));
    observer.resize();
    expect(beacon.style.top).toBe('82px');
    expect(beacon.style.width).toBe('136px');
    expect(raf).not.toHaveBeenCalled();
    cleanup();
  });

  it('tracks nested scrolling and window resizing, then removes both listeners', () => {
    const { parent, rect, cleanup, beacon, observer } = setup();
    rect.mockReturnValue(new DOMRect(40, 20, 100, 30));
    parent.dispatchEvent(new Event('scroll'));
    expect(beacon.style.top).toBe('12px');
    rect.mockReturnValue(new DOMRect(80, 20, 100, 30));
    window.dispatchEvent(new Event('resize'));
    expect(beacon.style.left).toBe('72px');
    cleanup();
    const calls = rect.mock.calls.length;
    parent.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
    expect(rect).toHaveBeenCalledTimes(calls);
    expect(observer.disconnect).toHaveBeenCalledTimes(1);
    expect(beacon.isConnected).toBe(false);
  });

  it('keeps a circle below the target and stops observing when discovered', () => {
    const { target, args, cleanup, beacon, observer } = setup('circle');
    expect(beacon.style.top).toBe('94px');
    expect(beacon.style.left).toBe('82px');
    expect(beacon.style.width).toBe('16px');
    expect(beacon.style.height).toBe('16px');
    target.click();
    expect(args.show).toHaveBeenCalledTimes(1);
    expect(observer.disconnect).toHaveBeenCalledTimes(1);
    expect(beacon.isConnected).toBe(false);
    cleanup();
    beaconStepEffect()(args)();
    expect(args.show).toHaveBeenCalledTimes(2);
    expect(observers).toHaveLength(1);
  });
});
