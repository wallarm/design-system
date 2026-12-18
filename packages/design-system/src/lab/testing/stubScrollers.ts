import { rs } from '@rstest/core';

/**
 * jsdom has no layout: every element gets a 100px viewport, and `scrollTo` moves `scrollTop` and
 * fires `scroll`, as a browser's does. Returns the restore.
 */
export function stubScrollers(): () => void {
  const height = rs.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100);
  const scrollTo = rs.spyOn(Element.prototype, 'scrollTo').mockImplementation(function (
    this: Element,
    to?: ScrollToOptions | number,
  ) {
    if (typeof to !== 'object' || to.top === undefined) return;
    this.scrollTop = to.top;
    this.dispatchEvent(new Event('scroll'));
  });
  return () => {
    height.mockRestore();
    scrollTo.mockRestore();
  };
}

/** Scrolls `el` to `top` and fires `scroll`, as a wheel does. */
export function scrollTo(el: Element, top: number) {
  el.scrollTop = top;
  el.dispatchEvent(new Event('scroll'));
}
