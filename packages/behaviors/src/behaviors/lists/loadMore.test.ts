// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The first case is UI SDK's "loading more" test (packages/core/test/listbox-rows.test.ts); the rest are ours.
import { afterEach, describe, expect, rs, test } from '@rstest/core';

import { createLoadMore, type ListStatus } from './loadMore';

afterEach(() => {
  document.body.innerHTML = '';
});

// A scroller with a fixed size and scroll height, as jsdom has no layout.
function scroller(clientHeight: number, scrollHeight: number) {
  const el = document.createElement('div');
  Object.defineProperties(el, {
    clientHeight: { get: () => clientHeight },
    scrollHeight: { get: () => scrollHeight },
  });
  return el;
}

function scrollTo(el: HTMLElement, top: number) {
  el.scrollTop = top;
  el.dispatchEvent(new Event('scroll'));
}

function setup(initial: { count?: number; status?: ListStatus } = {}) {
  const onLoadMore = rs.fn();
  const state: { count: number; status: ListStatus | undefined; last: string | undefined } = {
    count: initial.count ?? 20,
    status: initial.status,
    last: undefined,
  };
  const more = createLoadMore({
    count: () => state.count,
    status: () => state.status,
    last: () => state.last,
    onLoadMore: () => onLoadMore,
  });
  return { more, onLoadMore, state };
}

describe('createLoadMore', () => {
  test('asks once per page, never while loading, and again after a failure', () => {
    const { more, onLoadMore, state } = setup({ status: 'idle' });
    more.reached();
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    state.status = 'loading';
    state.count = 40;
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    state.status = 'idle';
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    state.status = 'error';
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(3);
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(4);
  });

  test('an absent status counts as idle', () => {
    const { more, onLoadMore } = setup();
    more.reached();
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  test('does nothing without onLoadMore', () => {
    const more = createLoadMore({
      count: () => 20,
      status: () => 'idle',
      onLoadMore: () => undefined,
    });
    expect(() => more.reached()).not.toThrow();
  });

  test('re-arms when the count drops, so a new query that lands on the old count still pages', () => {
    const { more, onLoadMore, state } = setup({ count: 40, status: 'idle' });
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // A new query: the list shrinks while it loads, then lands on the old count.
    state.count = 20;
    state.status = 'loading';
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    state.count = 40;
    state.status = 'idle';
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  test('a new list at the same count with another last row asks again; the same last row does not', () => {
    const { more, onLoadMore, state } = setup({ count: 50, status: 'idle' });
    state.last = 'a49';
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // A new query's page 0 lands on the count the old query's page was asked at.
    state.last = 'x49';
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    more.reached();
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  test('a capture scroll on a descendant within 40px of its end pages', () => {
    const { more, onLoadMore } = setup();
    const content = document.createElement('div');
    const list = scroller(200, 1000);
    content.append(list);
    document.body.append(content);
    const unbind = more.bind(content);

    scrollTo(list, 759); // 41px from the end
    expect(onLoadMore).not.toHaveBeenCalled();
    scrollTo(list, 760); // 40px from the end
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    unbind();
    document.body.dispatchEvent(new Event('scroll'));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  test('a scroll outside the bound element is ignored', () => {
    const { more, onLoadMore } = setup();
    const content = document.createElement('div');
    const outside = scroller(200, 200);
    document.body.append(content, outside);
    more.bind(content);
    scrollTo(outside, 0);
    document.dispatchEvent(new Event('scroll'));
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  test('stops after unbind', () => {
    const { more, onLoadMore } = setup();
    const content = document.createElement('div');
    const list = scroller(200, 220);
    content.append(list);
    document.body.append(content);
    more.bind(content)();
    scrollTo(list, 20);
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  test('accept picks which scrollers page', () => {
    const { more, onLoadMore } = setup();
    const content = document.createElement('div');
    const top = scroller(200, 220);
    top.setAttribute('data-load-more', '');
    const deep = scroller(200, 220);
    content.append(top, deep);
    document.body.append(content);
    more.bind(content, target => target.matches('[data-load-more]'));

    scrollTo(deep, 20);
    expect(onLoadMore).not.toHaveBeenCalled();
    scrollTo(top, 20);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});

describe('createLoadMore, ours: the start edge and the page', () => {
  test('asks once near the top with edge start, keyed by the first row', () => {
    const onLoadMore = rs.fn();
    let first = 'a';
    const gate = createLoadMore({
      count: () => 20,
      status: () => 'idle',
      onLoadMore: () => onLoadMore,
      last: () => first,
      edge: 'start',
    });
    const el = document.createElement('div');
    Object.defineProperties(el, {
      scrollTop: { value: 400, writable: true },
      clientHeight: { value: 100 },
      scrollHeight: { value: 1000 },
    });
    document.body.append(el);
    const unbind = gate.bind(el);
    el.dispatchEvent(new Event('scroll'));
    expect(onLoadMore).not.toHaveBeenCalled();
    el.scrollTop = 10;
    el.dispatchEvent(new Event('scroll'));
    el.dispatchEvent(new Event('scroll'));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    first = 'older';
    el.dispatchEvent(new Event('scroll'));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    unbind();
    el.remove();
  });

  test('bound to the document, hears the page scroll', () => {
    const onLoadMore = rs.fn();
    const gate = createLoadMore({
      count: () => 20,
      status: () => 'idle',
      onLoadMore: () => onLoadMore,
    });
    const page = document.createElement('div');
    Object.defineProperties(page, {
      scrollTop: { value: 960 },
      clientHeight: { value: 40 },
      scrollHeight: { value: 1000 },
    });
    Object.defineProperty(document, 'scrollingElement', { configurable: true, get: () => page });
    const unbind = gate.bind(document);
    document.dispatchEvent(new Event('scroll'));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    unbind();
    Reflect.deleteProperty(document, 'scrollingElement');
  });
});
