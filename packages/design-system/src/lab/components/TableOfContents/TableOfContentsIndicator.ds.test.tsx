// The DS oracle: components/TableOfContents/TableOfContentsIndicator.test.tsx, unchanged but for the import lines.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { nextFrame, setupOverlayTimers } from '../../../testUtils/overlayTimers';
import { TableOfContents, TableOfContentsItem } from './index';

const observers = new Set<TestResizeObserver>();
class TestResizeObserver implements ResizeObserver {
  targets = new Set<Element>();
  constructor(private callback: ResizeObserverCallback) {
    observers.add(this);
  }
  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.targets.clear();
  }
  notify() {
    this.callback([], this);
  }
}

const fixture = (value?: string, extra = false) => (
  <TableOfContents data-testid='toc' value={value}>
    <TableOfContentsItem value='a' data-testid='row-a'>
      A
    </TableOfContentsItem>
    {extra && <TableOfContentsItem value='extra'>Extra</TableOfContentsItem>}
    <TableOfContentsItem value='b' level={2} data-testid='row-b'>
      B
    </TableOfContentsItem>
  </TableOfContents>
);

const geometry = (id: string, top: number, height: number) => {
  const row = screen.getByTestId(id);
  const item = row.parentElement;
  if (!item) throw new Error('Expected the row inside a list item');
  Object.defineProperties(row, {
    offsetTop: { configurable: true, value: 0 },
    offsetLeft: { configurable: true, value: 0 },
    offsetHeight: { configurable: true, value: height },
    offsetParent: { configurable: true, value: item },
  });
  Object.defineProperties(item, {
    offsetTop: { configurable: true, value: top },
    offsetLeft: { configurable: true, value: 3 },
    offsetParent: { configurable: true, value: screen.getByTestId('toc--list') },
  });
};

const resize = () =>
  act(() => {
    for (const observer of observers) if (observer.targets.size) observer.notify();
  });
const indicator = () => screen.getByTestId('toc--indicator');

describe('TableOfContents — travelling indicator', () => {
  setupOverlayTimers();
  const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');
  beforeEach(() => {
    observers.clear();
    rs.stubGlobal('ResizeObserver', TestResizeObserver);
  });
  afterEach(() => {
    rs.unstubAllGlobals();
    if (originalFonts) Object.defineProperty(document, 'fonts', originalFonts);
    else Reflect.deleteProperty(document, 'fonts');
  });

  it('positions one decorative bar immediately, then retargets the same node with row height', async () => {
    const { rerender } = render(fixture('a'));
    geometry('row-a', 3, 32);
    geometry('row-b', 36, 52);
    resize();
    const bar = indicator();
    expect(screen.getAllByTestId('toc--indicator')).toHaveLength(1);
    expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(bar).not.toHaveAttribute('tabindex');
    expect(bar).toHaveClass('pointer-events-none', 'transition-none');
    expect(bar.style.getPropertyValue('--toc-indicator-y')).toBe('3px');
    expect(bar.style.getPropertyValue('--toc-indicator-x')).toBe('3px');
    await nextFrame();
    await nextFrame();
    expect(bar).toHaveClass(
      'transition-[translate,height,opacity]',
      'duration-indicator',
      'ease-panel',
      'motion-reduce:transition-opacity',
    );
    rerender(fixture('b'));
    expect(indicator()).toBe(bar);
    expect(bar.style.getPropertyValue('--toc-indicator-y')).toBe('36px');
    expect(bar.style.getPropertyValue('--toc-indicator-height')).toBe('52px');
    expect(within(screen.getByTestId('toc--list')).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByTestId('row-b')).toHaveAttribute('aria-current', 'location');
  });

  it('hides without an active row and shows a new position without sliding from the old one', async () => {
    const { rerender } = render(fixture('a'));
    geometry('row-a', 3, 32);
    geometry('row-b', 36, 32);
    resize();
    await nextFrame();
    await nextFrame();
    rerender(fixture('missing'));
    expect(indicator()).toHaveClass('opacity-0', 'transition-none');
    rerender(fixture('b'));
    expect(indicator()).toHaveClass('opacity-100', 'transition-none');
    expect(indicator().style.getPropertyValue('--toc-indicator-y')).toBe('36px');
  });

  it('remeasures when rows resize, items change or fonts finish loading', async () => {
    let resolveFonts: (() => void) | undefined;
    const ready = new Promise<void>(resolve => {
      resolveFonts = resolve;
    });
    const fonts = Object.assign(new EventTarget(), { ready });
    Object.defineProperty(document, 'fonts', { configurable: true, value: fonts });
    const { rerender, unmount } = render(fixture('b'));
    geometry('row-b', 36, 32);
    resize();
    expect(
      [...observers].some(observer => observer.targets.has(screen.getByTestId('toc--list'))),
    ).toBe(true);
    expect(
      [...observers].some(observer =>
        observer.targets.has(screen.getByTestId('row-a').parentElement ?? document.body),
      ),
    ).toBe(true);
    geometry('row-b', 56, 52);
    resize();
    expect(indicator().style.getPropertyValue('--toc-indicator-y')).toBe('56px');
    expect(indicator().style.getPropertyValue('--toc-indicator-height')).toBe('52px');
    geometry('row-b', 89, 52);
    rerender(fixture('b', true));
    expect(indicator().style.getPropertyValue('--toc-indicator-y')).toBe('89px');
    geometry('row-b', 109, 52);
    await act(async () => {
      resolveFonts?.();
    });
    expect(indicator().style.getPropertyValue('--toc-indicator-y')).toBe('109px');
    geometry('row-b', 129, 52);
    await act(async () => {
      fonts.dispatchEvent(new Event('loadingdone'));
    });
    expect(indicator().style.getPropertyValue('--toc-indicator-y')).toBe('129px');
    geometry('row-b', 149, 52);
    await act(async () => {
      screen.getByTestId('row-a').textContent = 'A changed label';
    });
    expect(indicator().style.getPropertyValue('--toc-indicator-y')).toBe('149px');
    unmount();
    expect([...observers].every(observer => observer.targets.size === 0)).toBe(true);
  });

  it('uses one bar in the popover and places it afresh when the full view opens', async () => {
    render(
      <TableOfContents data-testid='toc' defaultView='minimized' value='a'>
        <TableOfContentsItem value='a'>A</TableOfContentsItem>
        <TableOfContentsItem value='b'>B</TableOfContentsItem>
      </TableOfContents>,
    );
    const dashes = screen.getByTestId('toc--dashes');
    fireEvent.pointerDown(dashes, { pointerType: 'touch' });
    fireEvent.click(dashes);
    await act(() => Promise.resolve());
    expect(
      within(screen.getByTestId('toc--popover')).getAllByTestId('toc--indicator'),
    ).toHaveLength(1);
    fireEvent.click(screen.getByTestId('toc--toggle'));
    await act(() => Promise.resolve());
    expect(within(screen.getByTestId('toc--list')).getByTestId('toc--indicator')).toHaveClass(
      'transition-none',
    );
  });
});
