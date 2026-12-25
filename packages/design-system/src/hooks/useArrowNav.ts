import { type RefObject, useEffect } from 'react';

export interface UseArrowNavOptions {
  onArrowRight?: () => void;
  onArrowLeft?: () => void;
  onEnter?: () => void;
  orientation?: 'vertical' | 'horizontal';
  loop?: boolean;
  clickOnEnter?: boolean;
}

function isVisible(el: HTMLElement, container: HTMLElement): boolean {
  let current: HTMLElement | null = el;
  while (current && current !== container) {
    if (current.hidden || current.offsetWidth === 0 || current.offsetHeight === 0) return false;
    current = current.parentElement;
  }
  return !container.hidden;
}

/** One tab stop with arrow navigation. Vertical navigation, wrapping and Enter activation are the defaults. */
export function useArrowNav(
  containerRef: RefObject<HTMLElement | null>,
  selector: string,
  options?: UseArrowNavOptions,
): void {
  const {
    onArrowRight,
    onArrowLeft,
    onEnter,
    orientation = 'vertical',
    loop = true,
    clickOnEnter = true,
  } = options ?? {};
  useEffect(() => {
    const current = containerRef.current;
    if (!current) return;
    const container = current;
    const document = container.ownerDocument;
    const getCandidates = () => Array.from(container.querySelectorAll<HTMLElement>(selector));
    const getItems = () =>
      getCandidates().filter(el => !el.matches(':disabled') && isVisible(el, container));
    function syncTabIndex(preferred?: HTMLElement): void {
      const items = getItems();
      const target =
        preferred && items.includes(preferred)
          ? preferred
          : (items.find(el => el === document.activeElement) ??
            items.find(el => el.tabIndex === 0) ??
            items.find(el => el.getAttribute('aria-current') === 'page') ??
            items[0]);
      for (const item of getCandidates()) item.tabIndex = item === target ? 0 : -1;
    }
    function handleFocus(event: FocusEvent): void {
      if (event.target instanceof HTMLElement && getItems().includes(event.target)) {
        syncTabIndex(event.target);
      }
    }
    function handleKeyDown(event: KeyboardEvent): void {
      if (
        event.defaultPrevented ||
        !(event.target instanceof HTMLElement) ||
        !container.contains(event.target)
      ) {
        return;
      }
      const items = getItems();
      const index = items.indexOf(event.target);
      if (index < 0 || event.target.isContentEditable) return;
      const { key } = event;
      const rtl = orientation === 'horizontal' && getComputedStyle(container).direction === 'rtl';
      const previous = orientation === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
      const next = orientation === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
      if (key === 'Enter') {
        if (clickOnEnter) {
          event.preventDefault();
          event.target.click();
          onEnter?.();
        }
        return;
      }
      if (key !== previous && key !== next) {
        const callback =
          key === 'ArrowRight' ? onArrowRight : key === 'ArrowLeft' ? onArrowLeft : undefined;
        if (callback) {
          event.preventDefault();
          callback();
          return;
        }
      }
      let nextIndex = index;
      if (key === 'Home') nextIndex = 0;
      else if (key === 'End') nextIndex = items.length - 1;
      else if (key === next) {
        nextIndex = loop ? (index + 1) % items.length : Math.min(index + 1, items.length - 1);
      } else if (key === previous) {
        nextIndex = loop ? (index - 1 + items.length) % items.length : Math.max(index - 1, 0);
      } else return;
      event.preventDefault();
      const target = items[nextIndex];
      if (target) {
        syncTabIndex(target);
        target.focus();
      }
    }
    syncTabIndex();
    const observer = new MutationObserver(() => syncTabIndex());
    observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'hidden'],
    });
    container.addEventListener('focusin', handleFocus);
    // React's delegated consumer handlers run before this document bubble listener.
    // This lets preventDefault in a nested control or on the root retain its keys.
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      observer.disconnect();
      container.removeEventListener('focusin', handleFocus);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, selector, onArrowRight, onArrowLeft, onEnter, orientation, loop, clickOnEnter]);
}
