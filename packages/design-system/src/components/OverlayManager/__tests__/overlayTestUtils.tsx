import { rs } from '@rstest/core';
import { act } from '@testing-library/react';

/** zag registers a dismissable layer through raf, nextTick or setTimeout(0): gives each a turn. */
export const flushLayers = async () => {
  for (let i = 0; i < 10; i++) {
    await act(() => new Promise(resolve => setTimeout(resolve, 20)));
  }
};

/**
 * jsdom has no CSS animations, so an exit ends one frame after it starts. Makes the matching nodes
 * "animate" out instead: their exit then waits for an `animationend`. zag caches computed styles
 * per node, so call it before they mount.
 */
export const animateExit = (selector: string) => {
  const realGetComputedStyle = window.getComputedStyle.bind(window);
  rs.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    if (!element.matches(selector)) return realGetComputedStyle(element, pseudo);
    return {
      get animationName() {
        return element.getAttribute('data-state') === 'closed' ? 'exit' : 'enter';
      },
      animationDuration: '0.15s',
      display: 'block',
    } as unknown as CSSStyleDeclaration;
  });
};

/** A loader whose every call waits until the test resolves or rejects it. */
export const createDeferredLoad = <T,>() => {
  let pending: { resolve: (value: T) => void; reject: (error: unknown) => void } | undefined;
  const load = rs.fn(
    () =>
      new Promise<T>((resolve, reject) => {
        pending = { resolve, reject };
      }),
  );
  return {
    load,
    resolve: (value: T) => pending?.resolve(value),
    reject: (error: unknown) => pending?.reject(error),
  };
};

/**
 * jsdom has no layout, so zag's tabbable check (`offsetWidth` / `getClientRects`) sees nothing as
 * visible. Reports a width as a browser does, so initial focus runs as in production. Undone by
 * `rs.restoreAllMocks()`.
 */
export const stubTabbableLayout = () => {
  rs.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
};
