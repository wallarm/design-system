// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { afterEach, describe, expect, test } from '@rstest/core';

import { defined, ofType } from '../../tests/dom';
import { createFocusRecovery } from './focusRecovery';

interface ItemProps {
  parent?: string;
}

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  document.body.replaceChildren();
});

const tick = () => new Promise(resolve => setTimeout(resolve));
const byTestId = (id: string) => {
  const el = document.querySelector(`[data-testid="${id}"]`);
  return el instanceof HTMLElement ? el : null;
};

// Upstream binds a list primitive's items; here the items are bound by hand, as a slot's `bind` would.
function render(items: { value: string; parent?: string }[]) {
  const recovery = createFocusRecovery<ItemProps>({
    fallback: lost => (lost.props.parent ? byTestId(lost.props.parent) : undefined),
  });
  const unbind = new Map<string, () => void>();
  for (const { value, parent } of items) {
    const el = document.createElement('div');
    el.tabIndex = -1;
    el.dataset.testid = value;
    document.body.append(el);
    unbind.set(value, recovery.bind(el, { key: value, props: { parent } }));
  }
  return { unbind };
}

describe('createFocusRecovery', () => {
  test('focus that leaves with its part goes to the fallback', async () => {
    const { unbind } = render([{ value: 'a' }, { value: 'b', parent: 'a' }]);
    const b = ofType(byTestId('b'), HTMLElement);
    b.focus();
    // Like a framework removing the part: the element goes, then its cleanup runs.
    b.remove();
    defined(unbind.get('b'))();
    await tick();
    expect(document.activeElement).toBe(byTestId('a'));
  });

  test('focus that moved elsewhere first stays there', async () => {
    const { unbind } = render([{ value: 'a' }, { value: 'b', parent: 'a' }]);
    const other = document.createElement('button');
    document.body.append(other);
    const b = ofType(byTestId('b'), HTMLElement);
    b.focus();
    other.focus();
    await tick();
    b.remove();
    defined(unbind.get('b'))();
    await tick();
    expect(document.activeElement).toBe(other);
  });

  test('focus inside a nested part belongs to the innermost one', async () => {
    const recovery = createFocusRecovery<ItemProps>({
      fallback: lost => (lost.props.parent ? byTestId(lost.props.parent) : undefined),
    });
    const outer = document.createElement('div');
    outer.dataset.testid = 'outer';
    outer.tabIndex = -1;
    const inner = document.createElement('button');
    inner.dataset.testid = 'inner';
    outer.append(inner);
    document.body.append(outer);
    cleanups.push(recovery.bind(outer, { key: 'outer', props: {} }));
    const unbindInner = recovery.bind(inner, { key: 'inner', props: { parent: 'outer' } });
    inner.focus();
    inner.remove();
    unbindInner();
    await tick();
    expect(document.activeElement).toBe(outer);
  });

  function rebound() {
    const fallback = document.createElement('button');
    const el = document.createElement('button');
    document.body.append(fallback, el);
    const recovery = createFocusRecovery({ fallback: () => fallback });
    const part = { key: 'a', props: {} };
    el.focus();
    // Like StrictMode's second mount: the cleanup runs, then `bind` again.
    recovery.bind(el, part)();
    return { fallback, el, unbind: recovery.bind(el, part) };
  }

  test('a part bound again with focus inside keeps focus', async () => {
    const { el, unbind } = rebound();
    cleanups.push(unbind);
    await tick();
    expect(document.activeElement).toBe(el);
  });

  test('a part bound again with focus inside sends focus to the fallback when it leaves', async () => {
    const { fallback, el, unbind } = rebound();
    await tick();
    expect(document.activeElement).toBe(el);
    el.remove();
    unbind();
    await tick();
    expect(document.activeElement).toBe(fallback);
  });
});
