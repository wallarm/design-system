import { afterEach, expect } from '@rstest/core';
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';
import { collectNameWarnings } from '@wallarm-org/behaviors/testing';

// jest-dom ships a Vitest-only entry (`@testing-library/jest-dom/vitest`), so
// register its matchers on Rstest's `expect` directly. Their types come from
// `src/testUtils/rstest-env.d.ts`.
expect.extend(matchers);

// Lab parts nobody can name fail the test that rendered them (R233): a lab twin that renders the
// same unnamed element as its DS original is listed here, with the lab test that triggers it.
// Shrink-only: delete a key once no lab test triggers it.
const KNOWN_UNNAMED: Record<string, string> = {
  'button.root':
    'icon-only button from the ported DS story, unnamed as in DS (Skeleton.test.tsx > Shapes, Wrap)',
  'command.input':
    'Command input has only a placeholder, as DS Command (Command.test.tsx > details.cancel() keeps the value > on escape)',
  'dialog.content': 'Dialog fixtures with no title, as in DS (Dialog.test.tsx)',
  'drawer.content':
    'Drawer fixtures with no title, as in DS (Drawer.test.tsx; TimeDropdown.test.tsx > Inside a lab Drawer)',
  'input.root':
    'Input rendered with no label, as DS Input (Input.test.tsx > Attribute pass-through; Field.test.tsx)',
  'textarea.root':
    'Textarea rendered with no label, as DS Textarea (Textarea.test.tsx > Attribute pass-through)',
  'password-input.control':
    'PasswordInput rendered with no label, as DS PasswordInput (PasswordInput.test.tsx)',
  'number-input.input':
    'NumberInput rendered with no label, as DS (NumberInput.test.tsx > Attribute pass-through (wrapper-level))',
  'popover.content':
    'Popover/Calendar content with no title, as DS (Popover.test.tsx; Calendar.test.tsx > Attribute pass-through)',
  'select.trigger':
    'Select rendered with no label, as DS (Select.test.tsx; Dialog.test.tsx > a lab Select and DropdownMenu in a nested dialog)',
  'tabs.trigger':
    'icon-only tab from the ported Ark story, as DS (Tabs.test.tsx > IconsOnly; SegmentedTabs.test.tsx > WithIcons)',
  'toolbar.item':
    'icon-only item from the ported DS story (Toolbar.test.tsx > IconOnly: the toolbar passes checkPattern toolbar)',
  'tooltip.trigger':
    'icon-only trigger named by nothing, as DS Tooltip (Tooltip.test.tsx > Look parity > Basic)',
  'tour.content':
    'Tour step with no title, as DS (Tour.test.tsx > Status table > a function action next() on the last step)',
  'tree-view.checkbox':
    'row checkbox with no name of its own, as DS TreeView (TreeView.test.tsx > Checks > the checkbox is a tab stop after its row)',
};
// A change whose event its reason doesn't list fails the test too (the same drain).
// The check runs a task after mount: wait one (with the real timer) before unmounting.
const drain = collectNameWarnings();
// Testing Library only auto-registers cleanup when it finds a global `afterEach`
// at import time; unmount explicitly so the DOM never leaks between tests.
const later = globalThis.setTimeout;

afterEach(async () => {
  await new Promise(resolve => later(resolve));
  const warnings = drain();
  cleanup();
  expect(
    warnings.filter(m => !Object.keys(KNOWN_UNNAMED).some(p => m.startsWith(`[behaviors] ${p} `))),
  ).toEqual([]);
});

// Element is absent under `@rstest-environment node` (SSR tests).
if (typeof Element !== 'undefined') {
  // Mock scrollIntoView which is not implemented in jsdom
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  Element.prototype.scrollIntoView = () => {};

  // Mock scrollTo which jsdom omits; Zag UI's select uses it to reset the
  // content scroll position when value changes.
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  Element.prototype.scrollTo = (() => {}) as Element['scrollTo'];

  // Mock scrollBy which jsdom omits; the Table horizontal scroll controls call it.
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  Element.prototype.scrollBy = (() => {}) as Element['scrollBy'];

  // createAutoScroll reads what's under a dragging pointer and scrolls the window.
  document.elementsFromPoint ??= () => [];
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  window.scrollBy = (() => {}) as Window['scrollBy'];
}

// Mock IntersectionObserver which is not implemented in jsdom
global.IntersectionObserver = class IntersectionObserver {
  readonly root = null;
  readonly rootMargin = '0px';
  readonly thresholds: readonly number[] = [0];
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  observe() {}
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  unobserve() {}
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
} as unknown as typeof IntersectionObserver;

// Mock ResizeObserver which is not implemented in jsdom
global.ResizeObserver = class ResizeObserver {
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  observe() {}
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  unobserve() {}
  // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
  disconnect() {}
};

// jsdom omits visualViewport; @zag-js/tour reads it during boundary tracking
// and crashes after unmount in unrelated tests. Stub the minimum surface.
if (typeof window !== 'undefined' && !window.visualViewport) {
  (window as { visualViewport?: unknown }).visualViewport = {
    width: window.innerWidth,
    height: window.innerHeight,
    offsetLeft: 0,
    offsetTop: 0,
    pageLeft: 0,
    pageTop: 0,
    scale: 1,
    // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
    addEventListener() {},
    // biome-ignore lint/suspicious/noEmptyBlockStatements: intentional no-op mock
    removeEventListener() {},
    dispatchEvent: () => true,
  };
}

// jsdom does not implement layout on Range. CodeMirror measures text through
// Range#getClientRects / getBoundingClientRect (coordsAtPos, cursor drawing,
// tooltips) and throws "getClientRects is not a function" without them.
// Stub zero-size rects; layout-dependent behaviour is covered by Playwright E2E.
if (typeof document !== 'undefined' && typeof document.createRange === 'function') {
  const emptyRect = (): DOMRect =>
    typeof DOMRect === 'function'
      ? new DOMRect(0, 0, 0, 0)
      : ({
          x: 0,
          y: 0,
          width: 0,
          height: 0,
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          toJSON: () => ({}),
        } as DOMRect);

  const emptyRectList = (): DOMRectList =>
    ({
      length: 0,
      item: () => null,
      [Symbol.iterator]: function* () {
        yield* [] as DOMRect[];
      },
    }) as unknown as DOMRectList;

  const rangePrototype = Object.getPrototypeOf(document.createRange()) as Range;
  if (typeof rangePrototype.getClientRects !== 'function') {
    rangePrototype.getClientRects = emptyRectList;
  }
  if (typeof rangePrototype.getBoundingClientRect !== 'function') {
    rangePrototype.getBoundingClientRect = emptyRect;
  }
}

// user-event dispatches every jsdom pointer event at (0, 0). zag-js (>= 1.43.1) highlights a menu
// item on pointermove only while its focus-visible tracker reports the "pointer" modality, and that
// tracker ignores a move that repeats the last position — so once a focus change has flipped the
// modality to "virtual", a bare `user.click(menuItem)` never highlights the item and the click
// selects nothing. A real mouse always reaches a new position before it clicks: ahead of each move
// at the origin, show the document-level trackers a move at a fresh position. It is dispatched on
// `document`, so element handlers (React's root listener included) never see it. Registered at
// setup, so this capture listener runs before zag's own.
if (typeof document !== 'undefined' && typeof PointerEvent === 'function') {
  let freshPosition = 0;
  let dispatching = false;
  document.addEventListener(
    'pointermove',
    event => {
      if (dispatching || event.clientX !== 0 || event.clientY !== 0) return;
      dispatching = true;
      freshPosition += 1;
      document.dispatchEvent(
        new PointerEvent('pointermove', {
          clientX: freshPosition,
          clientY: freshPosition,
          pointerType: event.pointerType,
        }),
      );
      dispatching = false;
    },
    true,
  );
}
