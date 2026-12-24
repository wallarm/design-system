// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import type { ReactNode } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, render, screen } from '@testing-library/react';

import { realTimers } from '../../../tests/frames';
import {
  Content,
  Corner,
  Root,
  Scrollbar,
  ScrollToEnd,
  Thumb,
  useScrollAreaState,
  Viewport,
} from './ScrollArea';

// jsdom has no layout: each element's sizes come from this table, by test id.
type Box = Partial<
  Record<
    | 'clientHeight'
    | 'clientWidth'
    | 'scrollHeight'
    | 'scrollWidth'
    | 'offsetHeight'
    | 'offsetWidth'
    | 'top'
    | 'left',
    number
  >
>;
let boxes: Record<string, Box>;
const boxOf = (el: Element) => boxes[el.getAttribute('data-testid') ?? ''] ?? {};
const restores: (() => void)[] = [];
function stubLayout() {
  for (const key of ['clientHeight', 'clientWidth', 'scrollHeight', 'scrollWidth'] as const) {
    const spy = rs.spyOn(Element.prototype, key, 'get').mockImplementation(function (
      this: Element,
    ) {
      return boxOf(this)[key] ?? 0;
    });
    restores.push(() => spy.mockRestore());
  }
  for (const key of ['offsetHeight', 'offsetWidth'] as const) {
    const spy = rs.spyOn(HTMLElement.prototype, key, 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return boxOf(this)[key] ?? 0;
    });
    restores.push(() => spy.mockRestore());
  }
  const rect = rs.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: Element,
  ) {
    const box = boxOf(this);
    const top = box.top ?? 0;
    const left = box.left ?? 0;
    const width = box.offsetWidth ?? 0;
    const height = box.offsetHeight ?? 0;
    return new DOMRect(left, top, width, height);
  });
  restores.push(() => rect.mockRestore());
}

// One stub ResizeObserver class; `observers` holds the live instances.
type StubObserver = { callback: () => void; targets: Set<Element> };
let observers: StubObserver[];
function stubResizeObserver() {
  const original: unknown = Reflect.get(window, 'ResizeObserver');
  class Stub {
    targets = new Set<Element>();
    constructor(public callback: () => void) {
      observers.push(this);
    }
    observe(el: Element) {
      this.targets.add(el);
    }
    unobserve(el: Element) {
      this.targets.delete(el);
    }
    disconnect() {
      this.targets.clear();
    }
  }
  Reflect.set(window, 'ResizeObserver', Stub);
  restores.push(() => {
    Reflect.set(window, 'ResizeObserver', original);
  });
}
const resized = (el: Element) => {
  for (const observer of observers) if (observer.targets.has(el)) observer.callback();
};

// jsdom has no PointerEvent: a MouseEvent carrying the pointer fields.
function pointer(type: string, init: MouseEventInit & { pointerType?: string } = {}) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, buttons: 1, ...init });
  return Object.assign(event, {
    pointerId: 1,
    pointerType: init.pointerType ?? 'mouse',
    isPrimary: true,
  });
}
function wheel(init: WheelEventInit) {
  return new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
}

const VERTICAL: Record<string, Box> = {
  'area--viewport': { clientHeight: 100, scrollHeight: 400, clientWidth: 100, scrollWidth: 100 },
  'bar-y': { offsetHeight: 100, offsetWidth: 4 },
  'bar-x': { offsetHeight: 4, offsetWidth: 100 },
};

beforeEach(() => {
  boxes = { ...VERTICAL };
  observers = [];
  stubLayout();
});
afterEach(async () => {
  for (const restore of restores.splice(0)) restore();
  await realTimers();
});

function Fixture({
  children = <p>text</p>,
  tabStop,
  horizontal = false,
  corner = false,
}: {
  children?: ReactNode;
  tabStop?: boolean;
  horizontal?: boolean;
  corner?: boolean;
}) {
  return (
    <Root data-testid='area' tabStop={tabStop}>
      <Viewport>
        <Content>{children}</Content>
      </Viewport>
      <Scrollbar data-testid='bar-y'>
        <Thumb data-testid='thumb-y' />
      </Scrollbar>
      {horizontal && (
        <Scrollbar data-testid='bar-x' orientation='horizontal'>
          <Thumb data-testid='thumb-x' />
        </Scrollbar>
      )}
      {corner && <Corner />}
    </Root>
  );
}

const byId = (id: string) => screen.getByTestId(id);
const viewport = () => byId('area--viewport');

describe('scrollArea markup', () => {
  it('renders the slots, the orientation and no Zag markup', () => {
    render(<Fixture horizontal corner />);
    expect(byId('area')).toHaveAttribute('data-slot', 'scroll-area');
    expect(viewport()).toHaveAttribute('data-slot', 'scroll-area-viewport');
    expect(byId('area--content')).toHaveAttribute('data-slot', 'scroll-area-content');
    expect(byId('bar-y')).toHaveAttribute('data-slot', 'scroll-area-scrollbar');
    expect(byId('bar-y')).toHaveAttribute('data-orientation', 'vertical');
    expect(byId('bar-x')).toHaveAttribute('data-orientation', 'horizontal');
    expect(byId('thumb-y')).toHaveAttribute('data-slot', 'scroll-area-thumb');
    expect(byId('thumb-y')).toHaveAttribute('data-orientation', 'vertical');
    expect(byId('thumb-x')).toHaveAttribute('data-orientation', 'horizontal');
    expect(byId('area--corner')).toHaveAttribute('data-slot', 'scroll-area-corner');
    for (const el of [byId('area'), viewport(), byId('area--content')]) {
      expect(el).not.toHaveAttribute('dir');
      expect(el).not.toHaveAttribute('data-scope');
      expect(el).not.toHaveAttribute('data-part');
    }
    expect(byId('area')).not.toHaveAttribute('tabstop');
  });

  it('has no overflow flags before it measures (O7), and both after the mount', () => {
    const html: string[] = [];
    // The first render's markup, before any bind ran.
    const Spy = () => {
      const state = useScrollAreaState(s => s);
      html.push(JSON.stringify(state));
      return null;
    };
    render(
      <Root data-testid='area'>
        <Spy />
        <Viewport>
          <Content />
        </Viewport>
      </Root>,
    );
    expect(html[0]).toBe(
      JSON.stringify({ overflowX: false, overflowY: false, atEnd: true, sticking: false }),
    );
    expect(byId('area')).toHaveAttribute('data-overflow-y');
    expect(byId('area')).not.toHaveAttribute('data-overflow-x');
  });

  it('sets the overflow flags on the root, viewport, content, scrollbar and corner', () => {
    boxes['area--viewport'] = {
      clientHeight: 100,
      scrollHeight: 400,
      clientWidth: 100,
      scrollWidth: 300,
    };
    render(<Fixture horizontal corner />);
    for (const id of [
      'area',
      'area--viewport',
      'area--content',
      'bar-y',
      'bar-x',
      'area--corner',
    ]) {
      expect(byId(id)).toHaveAttribute('data-overflow-x');
      expect(byId(id)).toHaveAttribute('data-overflow-y');
    }
    expect(byId('thumb-y')).not.toHaveAttribute('data-overflow-y');
  });

  it('a viewport exactly as tall as its content does not overflow (strict)', () => {
    boxes['area--viewport'] = {
      clientHeight: 100,
      scrollHeight: 100,
      clientWidth: 100,
      scrollWidth: 100,
    };
    render(<Fixture />);
    expect(byId('area')).not.toHaveAttribute('data-overflow-y');
  });
});

describe('scrollArea measuring', () => {
  it('sizes and moves the thumb on the scrollbar and the thumb, never the root', () => {
    render(<Fixture />);
    // max(20, 100 × 100/400) = 25; room 75, max scroll 300.
    expect(byId('bar-y').style.getPropertyValue('--thumb-height')).toBe('25px');
    expect(byId('thumb-y').style.transform).toBe('translate3d(0px, 0px, 0px)');
    act(() => {
      viewport().scrollTop = 150;
      viewport().dispatchEvent(new Event('scroll'));
    });
    expect(byId('thumb-y').style.transform).toBe('translate3d(0px, 37.5px, 0px)');
    expect(byId('area').getAttribute('style')).toBeNull();
  });

  it('right to left follows the page (O1): the x thumb moves left as scrollLeft goes negative', () => {
    boxes['area--viewport'] = {
      clientHeight: 100,
      scrollHeight: 100,
      clientWidth: 100,
      scrollWidth: 400,
    };
    render(
      <Root data-testid='area'>
        <Viewport style={{ direction: 'rtl' }}>
          <Content />
        </Viewport>
        <Scrollbar data-testid='bar-x' orientation='horizontal'>
          <Thumb data-testid='thumb-x' />
        </Scrollbar>
      </Root>,
    );
    expect(viewport()).toHaveAttribute('data-at-right');
    expect(viewport()).not.toHaveAttribute('data-at-left');
    act(() => {
      viewport().scrollLeft = -150;
      viewport().dispatchEvent(new Event('scroll'));
    });
    expect(byId('thumb-x').style.transform).toBe('translate3d(-37.5px, 0px, 0px)');
    expect(viewport().style.getPropertyValue('--scroll-area-overflow-x-start')).toBe('150px');
    act(() => {
      viewport().scrollLeft = -300;
      viewport().dispatchEvent(new Event('scroll'));
    });
    expect(viewport()).toHaveAttribute('data-at-left');
  });

  it('keeps the 20 px minimum thumb', () => {
    boxes['area--viewport'] = {
      clientHeight: 100,
      scrollHeight: 10_000,
      clientWidth: 100,
      scrollWidth: 100,
    };
    render(<Fixture />);
    expect(byId('bar-y').style.getPropertyValue('--thumb-height')).toBe('20px');
  });

  it('writes data-at-* and the overflow distances on the viewport as it scrolls', () => {
    render(<Fixture />);
    expect(viewport()).toHaveAttribute('data-at-top');
    expect(viewport()).not.toHaveAttribute('data-at-bottom');
    expect(viewport().style.getPropertyValue('--scroll-area-overflow-y-end')).toBe('300px');
    act(() => {
      viewport().scrollTop = 300;
      viewport().dispatchEvent(new Event('scroll'));
    });
    expect(viewport()).not.toHaveAttribute('data-at-top');
    expect(viewport()).toHaveAttribute('data-at-bottom');
    expect(viewport().style.getPropertyValue('--scroll-area-overflow-y-start')).toBe('300px');
    expect(viewport().style.getPropertyValue('--scroll-area-overflow-y-end')).toBe('0px');
  });

  it('sets data-scrolling on the scrolled bar and clears it 1000 ms after the last scroll', () => {
    rs.useFakeTimers();
    render(<Fixture horizontal />);
    act(() => {
      viewport().scrollTop = 10;
      viewport().dispatchEvent(new Event('scroll'));
    });
    expect(byId('bar-y')).toHaveAttribute('data-scrolling');
    expect(byId('bar-x')).not.toHaveAttribute('data-scrolling');
    act(() => {
      rs.advanceTimersByTime(600);
      viewport().scrollTop = 20;
      viewport().dispatchEvent(new Event('scroll'));
      rs.advanceTimersByTime(999);
    });
    expect(byId('bar-y')).toHaveAttribute('data-scrolling');
    act(() => rs.advanceTimersByTime(1));
    expect(byId('bar-y')).not.toHaveAttribute('data-scrolling');
  });

  it('sizes the corner only while both axes overflow', () => {
    boxes['area--viewport'] = {
      clientHeight: 100,
      scrollHeight: 400,
      clientWidth: 100,
      scrollWidth: 300,
    };
    render(<Fixture horizontal corner />);
    const corner = byId('area--corner');
    expect(corner).toHaveAttribute('data-state', 'visible');
    expect(corner.style.getPropertyValue('--corner-width')).toBe('4px');
    expect(corner.style.getPropertyValue('--corner-height')).toBe('4px');
  });

  it('hides the corner when one axis fits', () => {
    render(<Fixture horizontal corner />);
    const corner = byId('area--corner');
    expect(corner).toHaveAttribute('data-state', 'hidden');
    expect(corner.style.getPropertyValue('--corner-width')).toBe('0px');
  });

  it('re-measures when a child of the content grows (O4)', () => {
    stubResizeObserver();
    boxes['area--viewport'] = {
      clientHeight: 100,
      scrollHeight: 100,
      clientWidth: 100,
      scrollWidth: 100,
    };
    render(
      <Fixture>
        <div data-testid='rows' />
      </Fixture>,
    );
    expect(byId('area')).not.toHaveAttribute('data-overflow-y');
    boxes['area--viewport'] = {
      clientHeight: 100,
      scrollHeight: 500,
      clientWidth: 100,
      scrollWidth: 100,
    };
    act(() => resized(byId('rows')));
    expect(byId('area')).toHaveAttribute('data-overflow-y');
  });

  it('a mount while hidden measures on its first show, not on a hidden report (Zag)', () => {
    let report: (entries: { intersectionRatio: number }[]) => void = () => undefined;
    class Stub {
      constructor(callback: typeof report) {
        report = callback;
      }
      observe = () => undefined;
      disconnect = () => undefined;
    }
    Reflect.set(window, 'IntersectionObserver', Stub);
    restores.push(() => {
      Reflect.deleteProperty(window, 'IntersectionObserver');
    });
    boxes['area--viewport'] = {};
    render(<Fixture />);
    expect(byId('area')).not.toHaveAttribute('data-overflow-y');
    boxes = { ...VERTICAL };
    act(() => report([{ intersectionRatio: 0 }]));
    expect(byId('area')).not.toHaveAttribute('data-overflow-y');
    act(() => report([{ intersectionRatio: 1 }]));
    expect(byId('area')).toHaveAttribute('data-overflow-y');
  });

  it('does not throw without ResizeObserver or IntersectionObserver', () => {
    expect(typeof ResizeObserver).toBe('undefined');
    expect(typeof IntersectionObserver).toBe('undefined');
    expect(() => render(<Fixture horizontal corner />)).not.toThrow();
  });
});

describe('scrollArea hover', () => {
  it('sets data-hover on the bars, thumbs and corner on enter and move, any pointer', () => {
    render(<Fixture horizontal corner />);
    const parts = ['bar-y', 'thumb-y', 'bar-x', 'thumb-x', 'area--corner'].map(byId);
    act(() => {
      byId('area').dispatchEvent(pointer('pointerenter', { bubbles: false }));
    });
    for (const el of parts) expect(el).toHaveAttribute('data-hover');
    act(() => {
      byId('area').dispatchEvent(pointer('pointerleave', { bubbles: false }));
    });
    for (const el of parts) expect(el).not.toHaveAttribute('data-hover');
    act(() => {
      viewport().dispatchEvent(pointer('pointermove', { pointerType: 'touch' }));
    });
    for (const el of parts) expect(el).toHaveAttribute('data-hover');
  });

  it('keeps data-hover when the pointer leaves for an element inside', () => {
    render(<Fixture />);
    act(() => {
      byId('area').dispatchEvent(pointer('pointerenter', { bubbles: false }));
      byId('area').dispatchEvent(
        pointer('pointerleave', { bubbles: false, relatedTarget: byId('thumb-y') }),
      );
    });
    expect(byId('bar-y')).toHaveAttribute('data-hover');
  });
});

describe('scrollArea pointer', () => {
  it('a thumb drag of 50 px scrolls 50 / room × max scroll', () => {
    render(<Fixture />);
    const thumb = byId('thumb-y');
    act(() => {
      thumb.dispatchEvent(pointer('pointerdown', { clientY: 10 }));
    });
    expect(byId('bar-y')).toHaveAttribute('data-dragging');
    expect(thumb).toHaveAttribute('data-dragging');
    expect(document.documentElement.style.userSelect).toBe('none');
    act(() => {
      document.dispatchEvent(pointer('pointermove', { clientY: 60 }));
    });
    // 50 / (100 − 25) × (400 − 100) = 200.
    expect(viewport().scrollTop).toBe(200);
    expect(byId('bar-y')).toHaveAttribute('data-scrolling');
    act(() => {
      document.dispatchEvent(pointer('pointerup', { clientY: 60, buttons: 0 }));
    });
    expect(thumb).not.toHaveAttribute('data-dragging');
    expect(document.documentElement.style.userSelect).toBe('');
  });

  it('a mouse move with no button down ends the drag; Escape does not', () => {
    render(<Fixture />);
    act(() => {
      byId('thumb-y').dispatchEvent(pointer('pointerdown', { clientY: 10 }));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(byId('thumb-y')).toHaveAttribute('data-dragging');
    act(() => {
      document.dispatchEvent(pointer('pointermove', { clientY: 60, buttons: 0 }));
    });
    expect(byId('thumb-y')).not.toHaveAttribute('data-dragging');
    expect(viewport().scrollTop).toBe(0);
  });

  // UI SDK 3e5593a0, packages/core/test/scroll-area-thumb.test.ts (the blur case).
  it('the window losing focus mid thumb drag ends it, leaving the content where the drag put it', () => {
    render(<Fixture />);
    act(() => {
      byId('thumb-y').dispatchEvent(pointer('pointerdown', { clientY: 10 }));
      document.dispatchEvent(pointer('pointermove', { clientY: 60 }));
    });
    expect(viewport().scrollTop).toBe(200);
    act(() => {
      window.dispatchEvent(new FocusEvent('blur'));
    });
    expect(byId('thumb-y')).not.toHaveAttribute('data-dragging');
    expect(document.documentElement.style.userSelect).toBe('');
    act(() => {
      document.dispatchEvent(pointer('pointermove', { clientY: 90 }));
      document.dispatchEvent(pointer('pointerup', { clientY: 90, buttons: 0 }));
    });
    expect(viewport().scrollTop).toBe(200);
  });

  it('a track press jumps so the thumb centres on the pointer, then drags', () => {
    render(<Fixture />);
    const bar = byId('bar-y');
    act(() => {
      bar.dispatchEvent(pointer('pointerdown', { clientY: 50 }));
    });
    // (50 − 12.5) / 75 × 300 = 150.
    expect(viewport().scrollTop).toBe(150);
    act(() => {
      document.dispatchEvent(pointer('pointermove', { clientY: 55 }));
    });
    expect(viewport().scrollTop).toBe(170);
    act(() => {
      document.dispatchEvent(pointer('pointerup', { buttons: 0 }));
    });
  });

  it('ignores a right-button track press and a press on the thumb jumps nowhere', () => {
    render(<Fixture />);
    act(() => {
      byId('bar-y').dispatchEvent(pointer('pointerdown', { clientY: 50, button: 2 }));
    });
    expect(viewport().scrollTop).toBe(0);
    act(() => {
      byId('thumb-y').dispatchEvent(pointer('pointerdown', { clientY: 50 }));
      document.dispatchEvent(pointer('pointerup', { buttons: 0 }));
    });
    expect(viewport().scrollTop).toBe(0);
  });

  it('a wheel over a bar mounted later scrolls the viewport (O5), and the page at the edge', () => {
    const { rerender } = render(<Fixture />);
    rerender(<Fixture horizontal />);
    boxes['area--viewport'] = {
      clientHeight: 100,
      scrollHeight: 400,
      clientWidth: 100,
      scrollWidth: 300,
    };
    const event = wheel({ deltaX: 30 });
    act(() => {
      byId('bar-x').dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);
    expect(viewport().scrollLeft).toBe(30);
    // At the top, an upward wheel is the page's.
    const up = wheel({ deltaY: -30 });
    byId('bar-y').dispatchEvent(up);
    expect(up.defaultPrevented).toBe(false);
  });

  it('a wheel in lines scrolls 16 px a line (O8) and ctrl+wheel is ignored', () => {
    render(<Fixture />);
    act(() => {
      byId('bar-y').dispatchEvent(wheel({ deltaY: 3, deltaMode: 1 }));
    });
    expect(viewport().scrollTop).toBe(48);
    const zoom = wheel({ deltaY: 30, ctrlKey: true });
    byId('bar-y').dispatchEvent(zoom);
    expect(zoom.defaultPrevented).toBe(false);
    expect(viewport().scrollTop).toBe(48);
  });
});

describe('scrollArea tab stop (O2)', () => {
  it('makes an overflowing viewport with nothing focusable a tab stop', () => {
    render(<Fixture />);
    expect(viewport()).toHaveAttribute('tabindex', '0');
  });

  it('not when it holds a button', () => {
    render(
      <Fixture>
        <button type='button'>Go</button>
      </Fixture>,
    );
    expect(viewport()).not.toHaveAttribute('tabindex');
  });

  it('not with tabStop false (active-descendant lists)', () => {
    render(<Fixture tabStop={false} />);
    expect(viewport()).not.toHaveAttribute('tabindex');
  });

  it('follows a tabStop change', () => {
    const { rerender } = render(<Fixture />);
    rerender(<Fixture tabStop={false} />);
    expect(viewport()).not.toHaveAttribute('tabindex');
    expect(viewport()).not.toHaveAttribute('tabstop');
  });

  it('not when nothing overflows: out of the tab order, so a browser cannot make it a stop', () => {
    boxes['area--viewport'] = {
      clientHeight: 100,
      scrollHeight: 100,
      clientWidth: 100,
      scrollWidth: 100,
    };
    render(<Fixture />);
    expect(viewport()).toHaveAttribute('tabindex', '-1');
  });
});

describe('ScrollArea native scrollbar', () => {
  it('hides it on the viewport inline, keeping the consumer style', () => {
    render(
      <Root>
        <Viewport data-testid='native-viewport' style={{ maxHeight: 120 }}>
          <Content>Rows</Content>
        </Viewport>
      </Root>,
    );
    const viewport = screen.getByTestId('native-viewport');
    expect(viewport.style.scrollbarWidth).toBe('none');
    expect(viewport.style.maxHeight).toBe('120px');
  });
});

// `stickToEnd` and the `scroll-to-end` part (UI SDK c0159a7b `scroll-area.ts`) on our
// `createStickToBottom`, as the DS Conversation follows its log.
describe('scrollArea stickToEnd', () => {
  function Log({ stickToEnd, stickThreshold }: { stickToEnd?: boolean; stickThreshold?: number }) {
    return (
      <Root data-testid='area' stickToEnd={stickToEnd} stickThreshold={stickThreshold}>
        <Viewport>
          <Content>
            <p>line</p>
          </Content>
        </Viewport>
        <ScrollToEnd data-testid='end'>Jump to latest</ScrollToEnd>
      </Root>
    );
  }
  // jsdom has no scrollTo: a smooth scroll lands at once.
  beforeEach(() => {
    const proto = Element.prototype;
    const original: unknown = Reflect.get(proto, 'scrollTo');
    proto.scrollTo = function (this: Element, options?: ScrollToOptions | number) {
      this.scrollTop = (typeof options === 'object' ? options.top : undefined) ?? this.scrollTop;
      this.dispatchEvent(new Event('scroll'));
    };
    restores.push(() => {
      Reflect.set(proto, 'scrollTo', original);
    });
  });
  const scrollTo = (top: number) =>
    act(() => {
      viewport().scrollTop = top;
      viewport().dispatchEvent(new Event('scroll'));
    });

  it('starts at the end and sticking, with the end button inert', () => {
    render(<Log stickToEnd />);
    expect(viewport().scrollTop).toBe(300);
    expect(byId('area')).toHaveAttribute('data-sticking', '');
    expect(byId('end')).toHaveAttribute('inert');
    expect(byId('end')).not.toHaveAttribute('data-visible');
    expect(byId('end')).toHaveAttribute('type', 'button');
  });

  it('a wheel up lets go and shows the button; its press sticks again', () => {
    render(<Log stickToEnd />);
    act(() => {
      viewport().dispatchEvent(new WheelEvent('wheel', { deltaY: -40 }));
    });
    scrollTo(100);
    expect(byId('area')).not.toHaveAttribute('data-sticking');
    expect(byId('end')).toHaveAttribute('data-visible', '');
    expect(byId('end')).not.toHaveAttribute('inert');
    act(() => byId('end').click());
    expect(viewport().scrollTop).toBe(300);
    expect(byId('area')).toHaveAttribute('data-sticking', '');
    expect(byId('end')).toHaveAttribute('inert');
  });

  it('scrolling back within stickThreshold of the end sticks again (the DS 70 px)', () => {
    render(<Log stickToEnd stickThreshold={70} />);
    act(() => {
      viewport().dispatchEvent(new WheelEvent('wheel', { deltaY: -40 }));
    });
    scrollTo(100);
    expect(byId('area')).not.toHaveAttribute('data-sticking');
    scrollTo(240);
    expect(byId('area')).toHaveAttribute('data-sticking', '');
  });

  it('without stickToEnd it starts where it is, and the button shows until the end', () => {
    render(<Log />);
    expect(viewport().scrollTop).toBe(0);
    expect(byId('area')).not.toHaveAttribute('data-sticking');
    expect(byId('end')).toHaveAttribute('data-visible', '');
    scrollTo(300);
    expect(byId('end')).toHaveAttribute('inert');
  });
});
