// Ported from components/ScrollArea/ScrollArea.test.tsx (every case, by test id instead of
// `data-part`) and ScrollArea.e2e.ts (the hover + wheel scenario as a unit check; the two at-rest
// screenshots are the lookParity cases below). The rest pins the lab API (spec §3.2, R156): the
// Zag geometry as classes, the private cascade (#4), the O6 scoping, the internal root slot.
import { type CSSProperties, createRef, type ReactElement, type ReactNode, type Ref } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import {
  TestIdProvider as KernelTestIdProvider,
  useTestId as useKernelTestId,
} from '@wallarm-org/behaviors/react';

import * as Ds from '../../../components/ScrollArea';
import * as DsStories from '../../../components/ScrollArea/ScrollArea.stories';
import { TestIdProvider, useTestId } from '../../../utils/testId';
import { lookParity } from '../../testing/lookParity';
import { scrollAreaParity } from '../../testing/scrollAreaParity';
import { scrollTo } from '../../testing/stubScrollers';
import type { Equals } from '../../testing/typeEquals';
import type {
  ScrollAreaContentProps,
  ScrollAreaCornerProps,
  ScrollAreaProps,
  ScrollAreaScrollbarProps,
  ScrollAreaViewportProps,
} from './index';
import * as Lab from './index';
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaScrollbar,
  ScrollAreaViewport,
} from './index';
import * as LabStories from './ScrollArea.stories';
import { ScrollAreaRoot, VISIBILITY } from './ScrollAreaRoot';

const byId = (id: string) => screen.getByTestId(id);

// jsdom has no layout: sizes by test id.
type Box = Partial<
  Record<'clientHeight' | 'clientWidth' | 'scrollHeight' | 'scrollWidth' | 'offsetHeight', number>
>;
let boxes: Record<string, Box> = {};
const restores: (() => void)[] = [];
function stubLayout() {
  const boxOf = (el: Element) => boxes[el.getAttribute('data-testid') ?? ''] ?? {};
  for (const key of ['clientHeight', 'clientWidth', 'scrollHeight', 'scrollWidth'] as const) {
    const spy = rs.spyOn(Element.prototype, key, 'get').mockImplementation(function (
      this: Element,
    ) {
      return boxOf(this)[key] ?? 0;
    });
    restores.push(() => spy.mockRestore());
  }
  const offset = rs
    .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
    .mockImplementation(function (this: HTMLElement) {
      return boxOf(this).offsetHeight ?? 0;
    });
  restores.push(() => offset.mockRestore());
}
afterEach(() => {
  for (const restore of restores.splice(0)) restore();
});

// The parts each DS e2e and unit case renders, under either the lab or the DS parts.
type K = typeof Lab | typeof Ds;
const Area = ({
  K,
  children,
  rootTestId = 'scroll-area',
  bars = ['vertical'],
}: {
  K: K;
  children: ReactNode;
  rootTestId?: string;
  bars?: ('vertical' | 'horizontal')[];
}): ReactElement => (
  <K.ScrollArea data-testid={rootTestId}>
    <K.ScrollAreaViewport>
      <K.ScrollAreaContent>{children}</K.ScrollAreaContent>
    </K.ScrollAreaViewport>
    {bars.map(orientation => (
      <K.ScrollAreaScrollbar key={orientation} orientation={orientation} />
    ))}
    <K.ScrollAreaCorner />
  </K.ScrollArea>
);

describe('Ref forwarding (DS ScrollArea.test.tsx)', () => {
  it('points a ScrollAreaViewport ref at the scroller, the only overflow-auto element', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ScrollArea data-testid='scroll-area'>
        <ScrollAreaViewport ref={ref}>
          <ScrollAreaContent>content</ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation='vertical' />
      </ScrollArea>,
    );
    expect(ref.current).toBe(byId('scroll-area--viewport'));
    expect([...container.querySelectorAll('.overflow-auto')]).toEqual([ref.current]);
  });

  it('points a ScrollAreaScrollbar ref at the scrollbar and a ScrollArea ref at the root', () => {
    const bar = createRef<HTMLDivElement>();
    const root = createRef<HTMLDivElement>();
    render(
      <ScrollArea ref={root} data-testid='scroll-area'>
        <ScrollAreaViewport>
          <ScrollAreaContent>content</ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar ref={bar} orientation='vertical' />
      </ScrollArea>,
    );
    expect(bar.current).toBe(byId('scroll-area--scrollbar'));
    expect(root.current).toBe(byId('scroll-area'));
  });

  // Moved from lab DropdownMenu.test.tsx ("DropdownMenuScrollArea", viewportRef cleanup).
  it('runs a viewport ref callback cleanup on unmount', () => {
    const seen: (HTMLElement | null)[] = [];
    const cleanup = rs.fn();
    const viewportRef = (el: HTMLDivElement | null) => {
      seen.push(el);
      return cleanup;
    };
    const { unmount } = render(
      <ScrollArea data-testid='area'>
        <ScrollAreaViewport ref={viewportRef}>
          <ScrollAreaContent>rows</ScrollAreaContent>
        </ScrollAreaViewport>
      </ScrollArea>,
    );
    expect(seen).toEqual([byId('area--viewport')]);
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });
});

describe('Test id cascading (DS ScrollArea.test.tsx)', () => {
  it('derives a slot test id for every part from the root, the thumb too (new)', () => {
    render(
      <Area K={Lab} bars={['vertical', 'horizontal']}>
        content
      </Area>,
    );
    for (const slot of ['viewport', 'content', 'corner']) {
      expect(byId(`scroll-area--${slot}`)).toBeInTheDocument();
    }
    expect(screen.getAllByTestId('scroll-area--scrollbar')).toHaveLength(2);
    expect(screen.getAllByTestId('scroll-area--thumb')).toHaveLength(2);
  });

  it('lets a consumer data-testid on each part win, with or without a root test id', () => {
    for (const rootTestId of ['scroll-area', undefined]) {
      const { unmount } = render(
        <ScrollArea data-testid={rootTestId}>
          <ScrollAreaViewport data-testid='viewport'>
            <ScrollAreaContent data-testid='content'>content</ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar data-testid='scrollbar' orientation='vertical' />
          <ScrollAreaCorner data-testid='corner' />
        </ScrollArea>,
      );
      expect(byId('viewport')).toHaveAttribute('data-slot', 'scroll-area-viewport');
      expect(byId('content')).toHaveAttribute('data-slot', 'scroll-area-content');
      expect(byId('scrollbar')).toHaveAttribute('data-slot', 'scroll-area-scrollbar');
      expect(byId('corner')).toHaveAttribute('data-slot', 'scroll-area-corner');
      expect(screen.queryByTestId('scroll-area--viewport')).toBe(null);
      unmount();
    }
  });

  it('gives the parts no test id without a root one', () => {
    const { container } = render(
      <ScrollArea>
        <ScrollAreaViewport>
          <ScrollAreaContent>x</ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar />
        <ScrollAreaCorner />
      </ScrollArea>,
    );
    expect(container.querySelector('[data-testid]')).toBe(null);
  });

  // A child reading the DS cascade: the root neither resets it nor replaces it (scroll-area-api #4).
  const Child = () => <span data-testid={useTestId('child')}>child</span>;
  it('children keep the outer cascade, with or without a root test id (#4)', () => {
    for (const rootTestId of ['scroll-area', undefined]) {
      const { unmount } = render(
        <TestIdProvider value='outer'>
          <ScrollArea data-testid={rootTestId}>
            <ScrollAreaViewport>
              <ScrollAreaContent>
                <Child />
              </ScrollAreaContent>
            </ScrollAreaViewport>
          </ScrollArea>
        </TestIdProvider>,
      );
      expect(byId('outer--child')).toBeInTheDocument();
      unmount();
    }
  });
  // A kernel part inside (a lab Select's item indicator) reads the kernel cascade: the kernel root
  // resets it to the area's test id, and the content gives the outer one back.
  const KernelChild = () => <span data-testid={useKernelTestId('child')}>child</span>;
  it('children keep the outer kernel cascade too', () => {
    for (const outer of ['outer', undefined]) {
      const { container, unmount } = render(
        <KernelTestIdProvider value={outer}>
          <ScrollArea data-testid='area'>
            <ScrollAreaViewport>
              <ScrollAreaContent>
                <KernelChild />
              </ScrollAreaContent>
            </ScrollAreaViewport>
          </ScrollArea>
        </KernelTestIdProvider>,
      );
      expect(container.querySelector('span')?.getAttribute('data-testid') ?? null).toBe(
        outer ? 'outer--child' : null,
      );
      unmount();
    }
  });
});

describe('Attribute pass-through', () => {
  it('forwards arbitrary data-* to the viewport element (DS)', () => {
    render(
      <ScrollArea data-testid='scroll-area'>
        <ScrollAreaViewport data-analytics-id='REQUEST_LIST'>
          <ScrollAreaContent>content</ScrollAreaContent>
        </ScrollAreaViewport>
      </ScrollArea>,
    );
    expect(byId('scroll-area--viewport')).toHaveAttribute('data-analytics-id', 'REQUEST_LIST');
  });

  it('className lands on the viewport and the scrollbar, style on the scrollbar (new)', () => {
    render(
      <ScrollArea data-testid='scroll-area'>
        <ScrollAreaViewport className='overscroll-none'>
          <ScrollAreaContent>content</ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar className='bg-bg-surface-2' style={{ zIndex: 5 }} />
      </ScrollArea>,
    );
    expect(byId('scroll-area--viewport')).toHaveClass('overscroll-none', 'h-full');
    expect(byId('scroll-area--scrollbar')).toHaveClass('bg-bg-surface-2', 'rounded-8');
    expect(byId('scroll-area--scrollbar').style.zIndex).toBe('5');
  });

  it('puts the root id verbatim (was scroll-area-${id}) and no dir (O1)', () => {
    render(<Area K={Lab}>content</Area>);
    const { unmount } = render(
      <ScrollArea id='list' data-testid='with-id'>
        <ScrollAreaViewport />
      </ScrollArea>,
    );
    expect(byId('with-id')).toHaveAttribute('id', 'list');
    unmount();
    // oxlint-disable-next-line wds/no-data-slot-locator -- every part of the area is the subject, named by its slot
    for (const el of document.querySelectorAll('[data-slot^=scroll-area]')) {
      expect(el).not.toHaveAttribute('dir');
      expect(el).not.toHaveAttribute('data-scope');
      expect(el).not.toHaveAttribute('data-part');
    }
  });

  it('the internal ScrollAreaRoot slot names the root: drawer-body, select-list', () => {
    for (const slot of ['drawer-body', 'select-list'] as const) {
      const { unmount } = render(
        <ScrollAreaRoot slot={slot} data-testid='root'>
          <ScrollAreaViewport />
          <ScrollAreaScrollbar />
        </ScrollAreaRoot>,
      );
      expect(byId('root')).toHaveAttribute('data-slot', slot);
      // The other parts keep theirs, and share the root's instance (the bar reads its flags).
      expect(byId('root--viewport')).toHaveAttribute('data-slot', 'scroll-area-viewport');
      expect(byId('root--scrollbar')).toHaveAttribute('data-slot', 'scroll-area-scrollbar');
      unmount();
    }
  });
});

describe("Zag's inline geometry as classes", () => {
  it('root, viewport, content, bars, thumbs and corner', () => {
    render(
      <Area K={Lab} bars={['vertical', 'horizontal']}>
        content
      </Area>,
    );
    expect(byId('scroll-area')).toHaveClass('relative', 'h-full', 'outline-none');
    expect(byId('scroll-area--viewport')).toHaveClass(
      'overflow-auto',
      '[scrollbar-width:none]',
      '[&::-webkit-scrollbar]:hidden',
    );
    expect(byId('scroll-area--content')).toHaveClass('min-w-fit', 'h-full');
    const [y, x] = screen.getAllByTestId('scroll-area--scrollbar');
    expect(y).toHaveClass('absolute', 'touch-none', 'select-none', 'end-0', 'top-4', 'bottom-4');
    expect(x).toHaveClass('absolute', 'touch-none', 'select-none', 'start-0', 'left-4', 'right-4');
    expect(x).toHaveClass('bottom-4');
    const [thumbY, thumbX] = screen.getAllByTestId('scroll-area--thumb');
    expect(thumbY).toHaveClass('w-4', 'h-(--thumb-height)');
    expect(thumbX).toHaveClass('h-4', 'w-(--thumb-width)');
    expect(byId('scroll-area--corner')).toHaveClass(
      'absolute',
      'bottom-0',
      'end-0',
      'w-(--corner-width)',
      'h-(--corner-height)',
    );
    expect(byId('scroll-area').style.length).toBe(0);
  });
});

// `[&X]:opacity-50` → X, with `&` the given root selector.
const selectorOf = (token: string, root: string) =>
  (token.match(/^\[(.*)\]:opacity-\d+$/)?.[1] ?? '').replaceAll('&', root).replaceAll('_', ' ');

describe('Hover + wheel (DS ScrollArea.e2e.ts "scroll content when using mouse wheel")', () => {
  beforeEach(() => {
    boxes = {
      'scroll-area--viewport': {
        clientHeight: 100,
        scrollHeight: 400,
        clientWidth: 100,
        scrollWidth: 100,
      },
      'scroll-area--scrollbar': { offsetHeight: 100 },
    };
    stubLayout();
  });

  it('hover shows the thumb (data-hover, the visibility rule) and a scroll moves it', () => {
    render(<Area K={Lab}>rows</Area>);
    const root = byId('scroll-area');
    const thumb = byId('scroll-area--thumb');
    const shown = selectorOf(VISIBILITY[1] ?? '', '[data-testid=scroll-area]');
    expect(root).toHaveAttribute('data-overflow-y');
    expect(document.querySelector(shown)).toBe(null);
    root.dispatchEvent(new MouseEvent('pointerenter'));
    expect(thumb).toHaveAttribute('data-hover');
    expect(byId('scroll-area--scrollbar')).toHaveAttribute('data-hover');
    expect(document.querySelector(shown)).toBe(thumb);
    const before = thumb.style.transform;
    // The native wheel over the viewport scrolls it (300 px, the e2e's wheel).
    scrollTo(byId('scroll-area--viewport'), 300);
    expect(thumb.style.transform).not.toBe(before);
    expect(thumb.style.transform).toBe('translate3d(0px, 75px, 0px)');
  });

  it('a wheel over the bar scrolls the viewport', () => {
    render(<Area K={Lab}>rows</Area>);
    const wheel = new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true });
    byId('scroll-area--scrollbar').dispatchEvent(wheel);
    expect(byId('scroll-area--viewport').scrollTop).toBe(120);
    expect(wheel.defaultPrevented).toBe(true);
  });
});

describe('Nested areas (O6)', () => {
  it("the outer root's visibility rules match its own thumb, never the inner area's", () => {
    render(
      <ScrollArea data-testid='outer'>
        <ScrollAreaViewport>
          <ScrollAreaContent>
            <ScrollArea data-testid='inner'>
              <ScrollAreaViewport />
              <ScrollAreaScrollbar data-testid='inner-bar' />
            </ScrollArea>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar data-testid='outer-bar' />
      </ScrollArea>,
    );
    // The outer overflows, the inner does not, the pointer is over both.
    byId('outer').setAttribute('data-overflow-y', '');
    byId('inner').removeAttribute('data-overflow-y');
    for (const id of ['outer--thumb', 'inner--thumb']) {
      byId(id).setAttribute('data-hover', '');
    }
    const matches = (token: string) => [
      ...document.querySelectorAll(selectorOf(token, '[data-testid=outer]')),
    ];
    const [, shown, , hidden] = VISIBILITY;
    expect(matches(shown ?? '')).toEqual([byId('outer-bar').firstElementChild]);
    expect(matches(hidden ?? '')).toEqual([]);
    // The DS rule (descendant selectors; jsdom lacks :has, the outer has the flag) reaches it.
    const ds = '[data-testid=outer] [data-orientation=vertical] [data-slot=scroll-area-thumb]';
    expect(document.querySelectorAll(ds)).toHaveLength(2);
  });
});

// The DS stories at rest (the e2e screenshots), and both axes.
const fixture = (bars: ('vertical' | 'horizontal')[]) => (K: K) => (
  <div className='h-320 w-320 overflow-hidden'>
    <Area K={K} bars={bars}>
      <div className='h-40 w-full'>1</div>
    </Area>
  </div>
);
const FIXTURES = {
  Vertical: fixture(['vertical']),
  Horizontal: fixture(['horizontal']),
  Both: fixture(['vertical', 'horizontal']),
};

describe('Look parity with components/ScrollArea', () => {
  for (const [name, story] of Object.entries(FIXTURES)) {
    it(`${name}: every part looks the same`, async () => {
      expect(
        await lookParity(story(Lab), story(Ds), {
          ...scrollAreaParity(),
          // The thumb test id is new (the DS thumb has none).
          labOnlyAttrs: { 'scroll-area-thumb': ['data-testid'] },
          // Zag renders the corner `visible` before its first measure, which jsdom never reaches;
          // the lab writes it on the first measure (no DS style reads it).
          ignoreAttrs: { 'scroll-area-corner': ['data-state'] },
        }),
      ).toBe('');
    });
  }
});

describe('Public API (spec §3.2)', () => {
  it('has a lab story for every DS story, plus Both, Nested and RTL', () => {
    const { Both, Nested, RTL, ...stories } = LabStories;
    expect([Both, Nested, RTL].every(Boolean)).toBe(true);
    expect(Object.keys(stories).sort()).toEqual(Object.keys(DsStories).sort());
  });

  it('exports the five parts', () => {
    expect(Object.keys(Lab).sort()).toEqual([
      'ScrollArea',
      'ScrollAreaContent',
      'ScrollAreaCorner',
      'ScrollAreaScrollbar',
      'ScrollAreaViewport',
    ]);
    expect(Object.keys(Lab).sort()).toEqual(Object.keys(Ds).sort());
  });

  it('pins the props', () => {
    type Div = 'id' | 'style' | 'onScroll' | 'aria-label';
    type Pins = [
      Equals<Extract<keyof ScrollAreaProps, 'asChild' | 'ids' | 'dir'>, never>,
      Equals<Extract<keyof ScrollAreaProps, 'slot' | 'tabStop'>, never>,
      Equals<Extract<keyof ScrollAreaViewportProps, 'asChild'>, never>,
      Equals<Extract<keyof ScrollAreaScrollbarProps, 'asChild' | 'children'>, never>,
      Equals<ScrollAreaScrollbarProps['orientation'], 'vertical' | 'horizontal' | undefined>,
      // New: className on the viewport, className and style on the scrollbar.
      Equals<ScrollAreaViewportProps['className'], string | undefined>,
      Equals<ScrollAreaScrollbarProps['className'], string | undefined>,
      Equals<ScrollAreaScrollbarProps['style'], CSSProperties | undefined>,
      Equals<ScrollAreaProps['ref'], Ref<HTMLDivElement> | undefined>,
      Equals<Pick<ScrollAreaProps, Div>, Pick<Ds.ScrollAreaProps, Div>>,
      Equals<Pick<ScrollAreaContentProps, Div>, Pick<Ds.ScrollAreaContentProps, Div>>,
      Equals<Pick<ScrollAreaCornerProps, Div>, Pick<Ds.ScrollAreaCornerProps, Div>>,
      Equals<ScrollAreaProps['data-testid'], Ds.ScrollAreaProps['data-testid']>,
      Equals<Parameters<typeof ScrollArea>, [props: ScrollAreaProps]>,
      Equals<ReturnType<typeof ScrollArea>, ReactElement>,
    ];
    const pins: Pins = [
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
    // `slot` (pinned above): the root slot is internal (ScrollAreaRoot).
    expect(pins.every(Boolean)).toBe(true);
  });
});
