import { createRef } from 'react';

import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';

import { captureAnalyticsClicks } from '../../testUtils/captureAnalyticsClicks';
import { TestIdProvider } from '../../utils/testId';
import { Scroller, ScrollerViewport, ScrollerPrevious, ScrollerNext } from './index';
import { revealItem } from './revealItem';
let frames: FrameRequestCallback[] = [];
const flush = () =>
  act(() => {
    const pending = frames;
    frames = [];
    for (const callback of pending) callback(0);
  });
beforeEach(() => {
  frames = [];
  rs.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
    frames.push(callback);
    return frames.length;
  });
  rs.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = [];
  });
});
afterEach(() => {
  cleanup();
  rs.restoreAllMocks();
});
const measure = () => {
  const viewport = screen.getByTestId('row--viewport');
  Object.defineProperties(viewport, {
    clientWidth: { value: 100, configurable: true },
    scrollWidth: { value: 400, configurable: true },
  });
  const scrollBy = rs.fn();
  viewport.scrollBy = scrollBy;
  flush();
  return { viewport, scrollBy };
};
describe('Scroller', () => {
  it('tracks start, middle, end and fitting rows with disabled pointer shortcuts', () => {
    render(
      <Scroller data-testid='row'>
        <ScrollerPrevious />
        <ScrollerViewport>
          <div>Content</div>
        </ScrollerViewport>
        <ScrollerNext />
      </Scroller>,
    );
    const { viewport } = measure();
    expect(screen.getByTestId('row')).toHaveAttribute('data-overflow');
    expect(screen.getByTestId('row--previous')).toBeDisabled();
    expect(screen.getByTestId('row--next')).not.toBeDisabled();
    viewport.scrollLeft = 150;
    fireEvent.scroll(viewport);
    flush();
    expect(viewport).not.toHaveAttribute('data-at-start');
    expect(viewport).not.toHaveAttribute('data-at-end');
    viewport.scrollLeft = 300;
    fireEvent.scroll(viewport);
    flush();
    expect(screen.getByTestId('row--next')).toBeDisabled();
    Object.defineProperty(viewport, 'scrollWidth', { value: 100 });
    fireEvent.scroll(viewport);
    flush();
    expect(viewport).not.toHaveAttribute('data-overflow');
    expect(screen.getByTestId('row--previous')).toBeDisabled();
    expect(screen.getByTestId('row--next')).toBeDisabled();
  });
  it('pages by 80 percent, preserves focus and reverses direction in RTL', () => {
    const onMouseDown = rs.fn();
    render(
      <Scroller data-testid='row'>
        <ScrollerPrevious disabled={false} />
        <ScrollerViewport>
          <div>
            <button data-testid='item'>Item</button>
          </div>
        </ScrollerViewport>
        <ScrollerNext onMouseDown={onMouseDown} />
      </Scroller>,
    );
    const { viewport, scrollBy } = measure();
    const item = screen.getByTestId('item');
    item.focus();
    expect(fireEvent.mouseDown(screen.getByTestId('row--next'))).toBe(false);
    expect(onMouseDown).toHaveBeenCalled();
    expect(item).toHaveFocus();
    fireEvent.click(screen.getByTestId('row--next'));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 80 });
    viewport.style.direction = 'rtl';
    fireEvent.click(screen.getByTestId('row--next'));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -80 });
    fireEvent.click(screen.getByTestId('row--previous'));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 80 });
  });
  it('forwards refs and opaque analytics to real controls and composes cancellable clicks', () => {
    const ref = createRef<HTMLButtonElement>();
    const captured = captureAnalyticsClicks();
    const onClick = rs.fn();
    const payload = '{ "label": "filters", "n": 2 }';
    render(
      <Scroller data-testid='row'>
        <ScrollerPrevious
          disabled={false}
          data-analytics-id='back'
          data-analytics-props={payload}
          onClick={onClick}
        />
        <ScrollerViewport data-analytics-id='viewport' data-analytics-props={payload}>
          <div />
        </ScrollerViewport>
        <ScrollerNext
          ref={ref}
          data-analytics-id='next'
          data-analytics-props={payload}
          onClick={event => {
            onClick();
            event.preventDefault();
          }}
        />
      </Scroller>,
    );
    const { scrollBy, viewport } = measure();
    const next = screen.getByTestId('row--next');
    expect(ref.current).toBe(next);
    expect(next.tagName).toBe('BUTTON');
    expect(next).toHaveAttribute('data-analytics-props', payload);
    expect(viewport).toHaveAttribute('data-analytics-props', payload);
    expect(screen.getByTestId('row--previous')).toHaveAttribute('data-analytics-props', payload);
    fireEvent.click(next);
    expect(onClick).toHaveBeenCalled();
    expect(captured).toHaveBeenCalledWith('next');
    expect(scrollBy).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('row--previous'));
    expect(captured).toHaveBeenCalledWith('back');
    viewport.scrollLeft = 300;
    fireEvent.scroll(viewport);
    flush();
    expect(next).toHaveAttribute('data-analytics-props', payload);
  });
  it('keeps an id-less root transparent and respects explicit part ids', () => {
    const { container, rerender } = render(
      <Scroller>
        <ScrollerViewport>
          <div />
        </ScrollerViewport>
        <ScrollerNext />
      </Scroller>,
    );
    expect(container.querySelectorAll('[data-testid]')).toHaveLength(0);
    rerender(
      <TestIdProvider value='outer'>
        <Scroller>
          <ScrollerViewport>
            <div />
          </ScrollerViewport>
          <ScrollerNext data-testid='override' />
        </Scroller>
      </TestIdProvider>,
    );
    expect(screen.getByTestId('outer--viewport')).toBeInTheDocument();
    expect(screen.getByTestId('override')).toBeInTheDocument();
  });
  it('names buttons, excludes shortcuts from Tab and gives the viewport no implicit role', () => {
    render(
      <Scroller data-testid='row'>
        <ScrollerPrevious disabled={false} />
        <ScrollerViewport>
          <div />
        </ScrollerViewport>
        <ScrollerNext disabled={false} />
      </Scroller>,
    );
    expect(screen.getByRole('button', { name: 'Scroll back' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: 'Scroll forward' })).toHaveAttribute(
      'tabindex',
      '-1',
    );
    expect(screen.getByTestId('row--viewport')).not.toHaveAttribute('role');
  });
  it('reveals an initial and subsequently selected item without scrolling the page', async () => {
    const scrollBy = rs.spyOn(HTMLElement.prototype, 'scrollBy').mockImplementation(() => {});
    rs.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
      return this.getAttribute('data-testid') === 'item'
        ? new DOMRect(200, 0, 40, 20)
        : new DOMRect(0, 0, 100, 20);
    });
    render(
      <Scroller data-testid='row'>
        <ScrollerViewport>
          <div>
            <button data-testid='item' role='tab' aria-selected='true'>
              Selected
            </button>
          </div>
        </ScrollerViewport>
      </Scroller>,
    );
    expect(scrollBy).toHaveBeenCalledWith({ left: 140, behavior: 'instant' });
    scrollBy.mockClear();
    await act(async () => {
      screen.getByTestId('item').setAttribute('aria-pressed', 'true');
    });
    expect(scrollBy).toHaveBeenCalledWith({ left: 140 });
  });
});
describe('revealItem', () => {
  it('respects both padding edges and aligns oversized items at the logical start', () => {
    const viewport = document.createElement('div');
    const item = document.createElement('div');
    document.body.append(viewport);
    viewport.style.scrollPaddingInlineStart = '20px';
    viewport.style.scrollPaddingInlineEnd = '20px';
    viewport.getBoundingClientRect = () => new DOMRect(0, 0, 200, 30);
    viewport.scrollBy = rs.fn();
    item.getBoundingClientRect = () => new DOMRect(50, 0, 50, 20);
    revealItem(viewport, item);
    expect(viewport.scrollBy).not.toHaveBeenCalled();
    item.getBoundingClientRect = () => new DOMRect(0, 0, 50, 20);
    revealItem(viewport, item);
    expect(viewport.scrollBy).toHaveBeenLastCalledWith({ left: -20 });
    item.getBoundingClientRect = () => new DOMRect(170, 0, 50, 20);
    revealItem(viewport, item);
    expect(viewport.scrollBy).toHaveBeenLastCalledWith({ left: 40 });
    item.getBoundingClientRect = () => new DOMRect(50, 0, 300, 20);
    revealItem(viewport, item);
    expect(viewport.scrollBy).toHaveBeenLastCalledWith({ left: 30 });
    viewport.remove();
  });
});
