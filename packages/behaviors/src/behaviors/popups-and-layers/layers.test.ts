import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { emulateAndroidBack, openCloseWatchers, pressBack } from '../../tests/androidBack';
import { defined, ofType } from '../../tests/dom';
import {
  bindPersistentLayer,
  escapeLayer,
  holdExiting,
  insideExiting,
  type Layer,
  type LayerOptions,
  layerFlags,
  layerOf,
  layerShared,
  persistentLayers,
  pushLayer,
  topLayer,
} from './layers';

const pushed: Layer[] = [];

function layer(options: Partial<Omit<LayerOptions, 'onDismiss'>> = {}) {
  const element = options.element ?? document.body.appendChild(document.createElement('div'));
  const onDismiss = rs.fn();
  const handle = pushLayer({ preset: 'popover', element, onDismiss, ...options });
  pushed.push(handle);
  return { handle, element, onDismiss };
}

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));

function pointer(type: string, target: EventTarget, pointerType = 'mouse', button = 0) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, composed: true, pointerType, button }),
  );
}
function click(target: EventTarget) {
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
}
function press(target: EventTarget, pointerType = 'mouse') {
  pointer('pointerdown', target, pointerType);
  pointer('pointerup', target, pointerType);
  click(target);
}
function pressEscape(init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
    ...init,
  });
  document.body.dispatchEvent(event);
  return event;
}

afterEach(() => {
  for (const handle of pushed.splice(0)) handle.remove();
  document.body.replaceChildren();
});

describe('layers', () => {
  it('pushes in order and sets --layer-index', () => {
    const a = layer();
    const b = layer({ parent: a.handle });
    expect(a.handle.index()).toBe(0);
    expect(b.handle.index()).toBe(1);
    expect(a.element.style.getPropertyValue('--layer-index')).toBe('0');
    expect(b.element.style.getPropertyValue('--layer-index')).toBe('1');
    expect(topLayer()).toBe(b.handle);

    a.handle.remove();
    expect(b.handle.index()).toBe(0);
    expect(b.element.style.getPropertyValue('--layer-index')).toBe('0');
  });

  it('Escape dismisses the top layer only', () => {
    const a = layer();
    const b = layer({ parent: a.handle });
    const reached = rs.fn();
    window.addEventListener('keydown', reached);
    const event = pressEscape();
    window.removeEventListener('keydown', reached);
    expect(b.onDismiss).toHaveBeenCalledWith('escape-key', event);
    expect(a.onDismiss).not.toHaveBeenCalled();
    // Like Ark: the key is marked handled but still propagates.
    expect(event.defaultPrevented).toBe(true);
    expect(reached).toHaveBeenCalled();
  });

  it('Escape already handled, or composing, dismisses nothing', () => {
    const a = layer();
    // Like Ark, a window listener runs first and can handle the key.
    window.addEventListener('keydown', event => event.preventDefault(), {
      capture: true,
      once: true,
    });
    pressEscape();
    pressEscape({ isComposing: true });
    expect(a.onDismiss).not.toHaveBeenCalled();
  });

  it('an Escape keydown with keyCode 229 does not dismiss', () => {
    const a = layer();
    // oxlint-disable-next-line typescript/no-deprecated -- 229 is the IME composition keyCode (Safari, no isComposing), which this pins
    pressEscape({ keyCode: 229 });
    expect(a.onDismiss).not.toHaveBeenCalled();
    expect(topLayer()).toBe(a.handle);
  });

  it('mouse outside press dismisses on the next frame after pointerdown, not on click', async () => {
    const a = layer();
    pointer('pointerdown', document.body);
    expect(a.onDismiss).not.toHaveBeenCalled();
    await frame();
    expect(a.onDismiss).toHaveBeenCalledTimes(1);
    expect(a.onDismiss).toHaveBeenCalledWith('outside-press', expect.any(PointerEvent));
  });

  it('right press outside dismisses too', async () => {
    const a = layer();
    pointer('pointerdown', document.body, 'mouse', 2);
    await frame();
    expect(a.onDismiss).toHaveBeenCalledTimes(1);
  });

  it('touch outside press waits for the click', async () => {
    const a = layer();
    pointer('pointerdown', document.body, 'touch');
    pointer('pointerup', document.body, 'touch');
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
    click(document.body);
    expect(a.onDismiss).toHaveBeenCalledTimes(1);
    expect(a.onDismiss).toHaveBeenCalledWith('outside-press', expect.any(MouseEvent));
  });

  it('deferred dismiss: pointerdown inside, click outside keeps the layer', async () => {
    const a = layer();
    pointer('pointerdown', a.element);
    pointer('pointerup', document.body);
    click(document.body);
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
  });

  it('a layer pushed after a press began is not dismissed by it', async () => {
    const a = layer();
    const opener = document.body.appendChild(document.createElement('button'));
    press(opener);
    // The click opens a layer whose inside() does not hold the opener.
    const b = layer();
    await frame();
    expect(a.onDismiss).toHaveBeenCalledTimes(1);
    expect(b.onDismiss).not.toHaveBeenCalled();
  });

  it('a layer pushed between a touch press and its click is not dismissed by it', () => {
    layer();
    pointer('pointerdown', document.body, 'touch');
    const b = layer();
    pointer('pointerup', document.body, 'touch');
    click(document.body);
    expect(b.onDismiss).not.toHaveBeenCalled();
  });

  it('a cancelled touch leaves nothing for a later click', async () => {
    const a = layer();
    pointer('pointerdown', document.body, 'touch');
    pointer('pointercancel', document.body, 'touch');
    await frame();
    // A keyboard or programmatic click, with no pointerdown before it.
    click(a.element.appendChild(document.createElement('button')));
    expect(a.onDismiss).not.toHaveBeenCalled();
  });

  it('press inside a logical child does not dismiss the parent', async () => {
    const a = layer();
    const b = layer({ parent: a.handle });
    expect(a.element.contains(b.element)).toBe(false);
    expect(a.handle.contains(b.element)).toBe(true);
    press(b.element);
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
    expect(b.onDismiss).not.toHaveBeenCalled();
  });

  it('press inside the parent dismisses the child only; outside both dismisses both', async () => {
    const a = layer();
    const b = layer({ parent: a.handle });
    press(a.element);
    await frame();
    expect(b.onDismiss).toHaveBeenCalledTimes(1);
    expect(a.onDismiss).not.toHaveBeenCalled();

    b.onDismiss.mockClear();
    press(document.body);
    await frame();
    expect(b.onDismiss).toHaveBeenCalledTimes(1);
    expect(a.onDismiss).toHaveBeenCalledTimes(1);
    expect(b.onDismiss.mock.invocationCallOrder[0]).toBeLessThan(
      a.onDismiss.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('press on an inside() node does not dismiss', async () => {
    const trigger = document.body.appendChild(document.createElement('button'));
    const a = layer({ inside: () => [trigger] });
    press(trigger);
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
  });

  it('press inside a later layer keeps the layers below', async () => {
    const a = layer();
    const b = layer();
    press(b.element);
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
  });

  it('press whose target left the DOM by the next frame dismisses nothing', async () => {
    const a = layer();
    const item = a.element.appendChild(document.createElement('button'));
    pointer('pointerdown', item);
    item.remove();
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
  });

  it('press on the page scrollbar does not dismiss', async () => {
    const a = layer();
    const root = document.documentElement;
    rs.spyOn(root, 'clientWidth', 'get').mockReturnValue(100);
    rs.spyOn(root, 'clientHeight', 'get').mockReturnValue(100);
    root.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerType: 'mouse',
        clientX: 105,
        clientY: 10,
      }),
    );
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
    rs.restoreAllMocks();
  });

  it('insideRect: a press inside the rect is inside, one outside dismisses', async () => {
    const a = layer({ insideRect: () => ({ left: 0, top: 0, right: 50, bottom: 50 }) });
    const at = (clientX: number, clientY: number) =>
      document.body.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', clientX, clientY }),
      );
    at(20, 30);
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
    at(80, 30);
    await frame();
    expect(a.onDismiss).toHaveBeenCalledWith('outside-press', expect.any(PointerEvent));
  });

  it('tooltip preset ignores outside press and outside focus by default', async () => {
    const a = layer({ preset: 'tooltip' });
    press(document.body);
    document.body.appendChild(document.createElement('button')).focus();
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
  });

  it('a tooltip layer does not shield the layers below, as Ark tooltips are no layers', async () => {
    const a = layer();
    const trigger = document.body.appendChild(document.createElement('button'));
    const tip = layer({ preset: 'tooltip', inside: () => [trigger] });
    press(trigger);
    await frame();
    expect(tip.onDismiss).not.toHaveBeenCalled();
    expect(a.onDismiss).toHaveBeenCalledTimes(1);
  });

  it('focus moving outside dismisses a popover on the next frame', async () => {
    const a = layer();
    const b = layer({ parent: a.handle });
    const inChild = b.element.appendChild(document.createElement('button'));
    inChild.focus();
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();

    const outside = document.body.appendChild(document.createElement('button'));
    outside.focus();
    expect(a.onDismiss).not.toHaveBeenCalled();
    await frame();
    expect(b.onDismiss).toHaveBeenCalledWith('focus-out', expect.any(FocusEvent));
    expect(a.onDismiss).toHaveBeenCalledWith('focus-out', expect.any(FocusEvent));
  });

  it('a layer pushed after focus moved is not dismissed by that focus', async () => {
    layer();
    document.body.appendChild(document.createElement('button')).focus();
    const b = layer();
    await frame();
    expect(b.onDismiss).not.toHaveBeenCalled();
  });

  it('focus that a press moves is left to the press', async () => {
    const a = layer({ dismissOnOutsidePress: () => false });
    const outside = document.body.appendChild(document.createElement('button'));
    pointer('pointerdown', outside);
    outside.focus();
    pointer('pointerup', outside);
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
  });

  it('dismissOnEscape false: Escape passes to the layer below', () => {
    const a = layer();
    const tip = layer({ preset: 'tooltip', parent: a.handle, dismissOnEscape: () => false });
    pressEscape();
    expect(tip.onDismiss).not.toHaveBeenCalled();
    expect(a.onDismiss).toHaveBeenCalledWith('escape-key', expect.any(KeyboardEvent));
  });

  it('a popover with dismissOnEscape false swallows Escape, like Ark', () => {
    const a = layer();
    const b = layer({ parent: a.handle, dismissOnEscape: () => false });
    const event = pressEscape();
    expect(b.onDismiss).not.toHaveBeenCalled();
    expect(a.onDismiss).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(true);
  });

  it('remove() drops the layer; Escape then reaches the layer below', () => {
    const a = layer();
    const b = layer({ parent: a.handle });
    b.handle.remove();
    expect(() => b.handle.remove()).not.toThrow();
    pressEscape();
    expect(b.onDismiss).not.toHaveBeenCalled();
    expect(a.onDismiss).toHaveBeenCalledTimes(1);

    a.handle.remove();
    expect(topLayer()).toBeUndefined();
    expect(pressEscape().defaultPrevented).toBe(false);
  });

  it("layerFlags reads modal and escape from a layer's options", () => {
    const dialog = layer({ preset: 'dialog', modal: () => true });
    expect(layerFlags(dialog.handle)).toEqual({ modal: true, takesEscape: true });
    const popover = layer({ dismissOnEscape: () => false });
    expect(layerFlags(popover.handle)).toEqual({ modal: false, takesEscape: false });
  });

  it('two module instances share one stack', async () => {
    rs.resetModules();
    const copy: typeof import('./layers') = await import('./layers');
    expect(copy.pushLayer).not.toBe(pushLayer);
    const a = layer();
    expect(copy.topLayer()).toBe(a.handle);
    expect(copy.layerShared()).toBe(layerShared());

    const onDismiss = rs.fn();
    const b = copy.pushLayer({
      preset: 'popover',
      element: document.body.appendChild(document.createElement('div')),
      parent: a.handle,
      onDismiss,
    });
    pushed.push(b);
    expect(topLayer()).toBe(b);
    expect(b.index()).toBe(1);
    pressEscape();
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(a.onDismiss).not.toHaveBeenCalled();
  });
});

const page = () => document.body.appendChild(document.createElement('button'));

describe('layers: the modal wall', () => {
  // P (top-level popover) → modal dialog D → popover C (child of D).
  function stack(modal = true) {
    const p = layer();
    const d = layer({ preset: 'dialog', modal: () => modal });
    const c = layer({ parent: d.handle });
    return { p, d, c };
  }

  it('a press on the page closes C and D, not P', async () => {
    const { p, d, c } = stack();
    press(page());
    await frame();
    expect(c.onDismiss).toHaveBeenCalledWith('outside-press', expect.any(PointerEvent));
    expect(d.onDismiss).toHaveBeenCalledWith('outside-press', expect.any(PointerEvent));
    expect(p.onDismiss).not.toHaveBeenCalled();
  });

  it('a press on D closes C only', async () => {
    const { p, d, c } = stack();
    press(d.element);
    await frame();
    expect(c.onDismiss).toHaveBeenCalledTimes(1);
    expect(d.onDismiss).not.toHaveBeenCalled();
    expect(p.onDismiss).not.toHaveBeenCalled();
  });

  it('with D non-modal, a press on the page closes C, D and P', async () => {
    const { p, d, c } = stack(false);
    press(page());
    await frame();
    expect(c.onDismiss).toHaveBeenCalledTimes(1);
    expect(d.onDismiss).toHaveBeenCalledTimes(1);
    expect(p.onDismiss).toHaveBeenCalledTimes(1);
  });

  it('focus on the page closes C, not the modal D, and never reaches P', async () => {
    const { p, d, c } = stack();
    page().focus();
    await frame();
    expect(c.onDismiss).toHaveBeenCalledWith('focus-out', expect.any(FocusEvent));
    expect(d.onDismiss).not.toHaveBeenCalled();
    expect(p.onDismiss).not.toHaveBeenCalled();
  });

  it('a non-modal D closes with focus-outside', async () => {
    const d = layer({ preset: 'dialog', modal: () => false });
    page().focus();
    await frame();
    expect(d.onDismiss).toHaveBeenCalledWith('focus-out', expect.any(FocusEvent));
  });

  it('a bare dialog closes on an outside press, and on focus-outside only when not modal', async () => {
    const bare = layer({ preset: 'dialog' });
    press(page());
    await frame();
    expect(bare.onDismiss).toHaveBeenCalledWith('outside-press', expect.any(PointerEvent));
    bare.handle.remove();

    const modal = layer({ preset: 'dialog', modal: () => true });
    page().focus();
    await frame();
    expect(modal.onDismiss).not.toHaveBeenCalled();
    modal.handle.remove();

    const plain = layer({ preset: 'dialog' });
    page().focus();
    await frame();
    expect(plain.onDismiss).toHaveBeenCalledWith('focus-out', expect.any(FocusEvent));
  });

  it('a refusing dialog still takes Escape', () => {
    const p = layer();
    const d = layer({ preset: 'dialog', modal: () => true, dismissOnEscape: () => false });
    expect(pressEscape().defaultPrevented).toBe(true);
    expect(d.onDismiss).not.toHaveBeenCalled();
    expect(p.onDismiss).not.toHaveBeenCalled();
  });
});

describe('layers: styleTargets', () => {
  const index = (el: Element) => ofType(el, HTMLElement).style.getPropertyValue('--layer-index');

  it('get --layer-index on push and on a lower layer removal; keep it after their own removal', () => {
    const a = layer();
    const backdrop = document.body.appendChild(document.createElement('div'));
    const positioner = document.body.appendChild(document.createElement('div'));
    const b = layer({ preset: 'dialog', styleTargets: () => [backdrop, null, positioner] });
    expect(index(backdrop)).toBe('1');
    expect(index(positioner)).toBe('1');
    a.handle.remove();
    expect(index(backdrop)).toBe('0');
    expect(index(b.element)).toBe('0');
    const c = layer();
    expect(index(c.element)).toBe('1');
    b.handle.remove();
    // Through the exit, the parts keep their last value.
    expect(index(backdrop)).toBe('0');
    expect(index(positioner)).toBe('0');
    expect(index(c.element)).toBe('0');
  });

  it('a target bound after the push gets the index from sync()', () => {
    layer();
    let late: HTMLElement | null = null;
    const b = layer({ styleTargets: () => [late] });
    late = document.body.appendChild(document.createElement('div'));
    expect(index(late)).toBe('');
    b.handle.sync();
    expect(index(late)).toBe('1');
  });
});

describe('layers: the parent-close cascade', () => {
  it('reaches logical descendants only, deepest first, with no event', () => {
    const d1 = layer({ preset: 'dialog' });
    const d2 = layer({ preset: 'dialog', parent: d1.handle });
    const d3 = layer({ parent: () => d2.handle });
    const u = layer({ preset: 'dialog' });
    d1.handle.remove();
    expect(d2.onDismiss).toHaveBeenCalledTimes(1);
    expect(d2.onDismiss).toHaveBeenCalledWith('parent-close');
    expect(d2.onDismiss.mock.calls[0]).toHaveLength(1);
    expect(d3.onDismiss).toHaveBeenCalledWith('parent-close');
    expect(d3.onDismiss.mock.invocationCallOrder[0]).toBeLessThan(
      d2.onDismiss.mock.invocationCallOrder[0] ?? 0,
    );
    expect(u.onDismiss).not.toHaveBeenCalled();
    expect(topLayer()).toBe(u.handle);
  });

  it('a descendant that closes on parent-close is removed once', () => {
    const d1 = layer({ preset: 'dialog' });
    const onDismiss = rs.fn((reason: string) => {
      if (reason === 'parent-close') d2.remove();
    });
    const d2 = pushLayer({
      preset: 'dialog',
      element: document.body.appendChild(document.createElement('div')),
      parent: d1.handle,
      onDismiss,
    });
    pushed.push(d2);
    d1.handle.remove();
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(topLayer()).toBeUndefined();
  });

  it('a survivor (vetoed or controlled) is re-parented to the removed layer parent', async () => {
    const p = layer({ preset: 'dialog', modal: () => true });
    const d1 = layer({ preset: 'dialog', parent: p.handle });
    // It ignores parent-close, as a veto or a controlled open does.
    const d2 = layer({ preset: 'dialog', parent: d1.handle });
    d1.handle.remove();
    expect(d2.onDismiss).toHaveBeenCalledWith('parent-close');
    expect(d2.handle.index()).toBe(1);
    expect(p.handle.contains(d2.element)).toBe(true);
    // A press in D2 is inside P: nothing closes.
    press(d2.element);
    await frame();
    expect(p.onDismiss).not.toHaveBeenCalled();
    // Removing P now reaches D2 through its new parent.
    p.handle.remove();
    expect(d2.onDismiss).toHaveBeenCalledTimes(2);
  });

  it('a lazy parent getter resolves once the parent is pushed', () => {
    let d1: Layer | null = null;
    const child = layer({ parent: () => d1 });
    const parent = layer({ preset: 'dialog' });
    d1 = parent.handle;
    expect(parent.handle.contains(child.element)).toBe(true);
    parent.handle.remove();
    expect(child.onDismiss).toHaveBeenCalledWith('parent-close');
  });

  it('a child pushed before its parent sits above it once the getter resolves; the modal parent keeps it on sync()', () => {
    let d1: Layer | null = null;
    const child = layer({ parent: () => d1 });
    const release = rs.fn();
    const keep = rs.fn(() => release);
    const parent = layer({ preset: 'dialog', modal: () => true, keep });
    d1 = parent.handle;
    parent.handle.sync();
    expect(child.handle.index()).toBe(1);
    expect(parent.handle.index()).toBe(0);
    expect(topLayer()).toBe(child.handle);
    expect(child.element.style.getPropertyValue('--layer-index')).toBe('1');
    expect(keep).toHaveBeenCalledWith(child.element);
    pressEscape();
    expect(child.onDismiss).toHaveBeenCalledWith('escape-key', expect.any(KeyboardEvent));
    expect(parent.onDismiss).not.toHaveBeenCalled();
    child.handle.remove();
    expect(release).toHaveBeenCalledTimes(1);
  });
});

describe('layers: layerOf and holdExiting', () => {
  it('layerOf returns the top-most owning layer, undefined on the page', () => {
    const a = layer();
    const b = layer({ parent: a.handle });
    const inB = b.element.appendChild(document.createElement('span'));
    expect(layerOf(inB)).toBe(b.handle);
    expect(layerOf(a.element)).toBe(a.handle);
    expect(layerOf(page())).toBeUndefined();
  });

  it('a trap that refocuses inside synchronously dismisses nothing at the frame', async () => {
    const d = layer({ preset: 'dialog', modal: () => false });
    const inside = d.element.appendChild(document.createElement('button'));
    const pull = (event: FocusEvent) => {
      if (!(event.target instanceof Node) || !d.element.contains(event.target)) inside.focus();
    };
    document.addEventListener('focusin', pull, true);
    page().focus();
    document.removeEventListener('focusin', pull, true);
    await frame();
    expect(document.activeElement).toBe(inside);
    expect(d.onDismiss).not.toHaveBeenCalled();
  });

  it('focus landing in an exiting content is focus-outside for no layer', async () => {
    const a = layer();
    const leaving = document.body.appendChild(document.createElement('div'));
    const release = holdExiting(leaving);
    const button = leaving.appendChild(document.createElement('button'));
    expect(insideExiting(button)).toBe(true);
    expect(insideExiting(page())).toBe(false);
    button.focus();
    await frame();
    expect(a.onDismiss).not.toHaveBeenCalled();
    release();
    page().focus();
    button.focus();
    await frame();
    expect(a.onDismiss).toHaveBeenCalledWith('focus-out', expect.any(FocusEvent));
  });
});

describe('layers: keep and persistent layers', () => {
  it('a layer pushed above a modal is kept by it, with its style targets; remove releases', () => {
    const release = rs.fn();
    const keep = rs.fn(() => release);
    const m = layer({ preset: 'dialog', modal: () => true, keep });
    const nonModalKeep = rs.fn(() => release);
    const n = layer({ preset: 'dialog', modal: () => false, keep: nonModalKeep });
    expect(keep).toHaveBeenCalledWith(n.element);
    keep.mockClear();
    const backdrop = document.body.appendChild(document.createElement('div'));
    const c = layer({ styleTargets: () => [backdrop, null] });
    expect(keep).toHaveBeenCalledTimes(2);
    expect(keep).toHaveBeenCalledWith(c.element);
    expect(keep).toHaveBeenCalledWith(backdrop);
    expect(nonModalKeep).not.toHaveBeenCalled();
    expect(m.handle.keep(backdrop)).toBe(release);
    keep.mockClear();
    release.mockClear();
    c.handle.remove();
    expect(release).toHaveBeenCalledTimes(2);
    // No keep: a no-op release.
    expect(() => c.handle.keep(backdrop)()).not.toThrow();
  });

  it('a style target bound after the push is kept by the modal below on sync(), once', () => {
    const release = rs.fn();
    const keep = rs.fn(() => release);
    layer({ preset: 'dialog', modal: () => true, keep });
    let backdrop: HTMLElement | null = null;
    const c = layer({ preset: 'dialog', styleTargets: () => [backdrop] });
    keep.mockClear();
    backdrop = document.body.appendChild(document.createElement('div'));
    c.handle.sync();
    c.handle.sync();
    expect(keep).toHaveBeenCalledTimes(1);
    expect(keep).toHaveBeenCalledWith(backdrop);
    c.handle.remove();
    expect(release).toHaveBeenCalledTimes(2);
  });

  it('a press or focus in a persistent layer dismisses nothing; Escape still closes', async () => {
    const d = layer({ preset: 'dialog', modal: () => false });
    const p = layer({ parent: d.handle });
    const region = document.body.appendChild(document.createElement('section'));
    const toast = region.appendChild(document.createElement('button'));
    const release = bindPersistentLayer(region);
    expect(persistentLayers()).toEqual([region]);
    press(toast);
    toast.focus();
    await frame();
    expect(d.onDismiss).not.toHaveBeenCalled();
    expect(p.onDismiss).not.toHaveBeenCalled();
    pressEscape();
    expect(p.onDismiss).toHaveBeenCalledWith('escape-key', expect.any(KeyboardEvent));
    release();
    release();
    expect(persistentLayers()).toEqual([]);
    press(toast);
    await frame();
    expect(d.onDismiss).toHaveBeenCalledWith('outside-press', expect.any(PointerEvent));
  });

  it('focus that lands outside, then moves into a persistent layer before the frame, dismisses nothing', async () => {
    const d = layer({ preset: 'dialog', modal: () => false });
    const outside = document.body.appendChild(document.createElement('button'));
    const region = document.body.appendChild(document.createElement('section'));
    const toast = region.appendChild(document.createElement('button'));
    const release = bindPersistentLayer(region);
    outside.focus();
    toast.focus();
    await frame();
    release();
    expect(d.onDismiss).not.toHaveBeenCalled();
  });

  it('binding a persistent layer calls keep on every open layer that has one', () => {
    const release = rs.fn();
    const keep = rs.fn(() => release);
    layer({ preset: 'dialog', modal: () => true, keep });
    layer();
    const region = document.body.appendChild(document.createElement('div'));
    const unbind = bindPersistentLayer(region);
    expect(keep).toHaveBeenCalledWith(region);
    unbind();
    expect(release).toHaveBeenCalledTimes(1);
  });
});

describe('layers: controlled elements', () => {
  function setup(attrs: { expanded?: string; role?: string; modal?: boolean } = {}) {
    const d = layer({ preset: 'dialog', modal: () => true });
    const trigger = d.element.appendChild(document.createElement('button'));
    trigger.setAttribute('aria-expanded', attrs.expanded ?? 'true');
    trigger.setAttribute('aria-controls', 'other x');
    const list = document.body.appendChild(document.createElement('div'));
    list.id = 'x';
    list.setAttribute('role', attrs.role ?? 'listbox');
    if (attrs.modal) list.setAttribute('aria-modal', 'true');
    const option = list.appendChild(document.createElement('div'));
    return { d, option };
  }

  it('a press in an expanded aria-controls listbox is inside the layer', async () => {
    const { d, option } = setup();
    expect(d.handle.contains(option)).toBe(true);
    press(option);
    await frame();
    expect(d.onDismiss).not.toHaveBeenCalled();
  });

  for (const [name, attrs] of [
    ['aria-expanded=false', { expanded: 'false' }],
    ['role=tooltip', { role: 'tooltip' }],
    ['aria-modal=true', { modal: true }],
  ] as const) {
    it(`with ${name} the press dismisses`, async () => {
      const { d, option } = setup(attrs);
      press(option);
      await frame();
      expect(d.onDismiss).toHaveBeenCalledTimes(1);
    });
  }
});

describe('layers: the realm', () => {
  it('keeps working on an older copy record without the new fields', async () => {
    const key = Symbol.for('wds.layers@1');
    const current: unknown = Reflect.get(globalThis, key);
    Reflect.set(globalThis, key, { layers: [], shared: { openTooltip: null }, stop: null });
    try {
      rs.resetModules();
      const copy: typeof import('./layers') = await import('./layers');
      const region = document.body.appendChild(document.createElement('div'));
      const element = document.body.appendChild(document.createElement('div'));
      const onDismiss = rs.fn();
      const d = copy.pushLayer({ preset: 'dialog', element, onDismiss });
      const release = copy.bindPersistentLayer(region);
      const done = copy.holdExiting(document.body.appendChild(document.createElement('div')));
      expect(copy.persistentLayers()).toEqual([region]);
      press(region);
      await frame();
      expect(onDismiss).not.toHaveBeenCalled();
      release();
      done();
      d.remove();
    } finally {
      Reflect.set(globalThis, key, current);
    }
  });
});

// Shadow roots and iframes (UI SDK 2fe3fbe2 and `listenIn`): the press or focus is read where it
// happened, and a layer in an iframe's document hears that document.
describe('layers: shadow roots, iframes and the window blur', () => {
  it('focus moving between buttons of a content inside a shadow root keeps it open', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const shadow = host.attachShadow({ mode: 'open' });
    const element = shadow.appendChild(document.createElement('div'));
    const one = element.appendChild(document.createElement('button'));
    const two = element.appendChild(document.createElement('button'));
    const { onDismiss } = layer({ element });
    one.focus();
    two.focus();
    await frame();
    expect(onDismiss).not.toHaveBeenCalled();
    const outside = document.body.appendChild(document.createElement('button'));
    outside.focus();
    await frame();
    expect(onDismiss).toHaveBeenCalledWith('focus-out', expect.any(FocusEvent));
  });

  it('a press on a button in a shadow root inside the content keeps it open', async () => {
    const { element, onDismiss } = layer();
    const custom = element.appendChild(document.createElement('span'));
    const button = custom
      .attachShadow({ mode: 'open' })
      .appendChild(document.createElement('button'));
    pointer('pointerdown', button);
    await frame();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("a layer in an iframe hears that document's Escape and presses", async () => {
    const iframe = document.body.appendChild(document.createElement('iframe'));
    const doc = defined(iframe.contentDocument, 'the frame document');
    const element = doc.body.appendChild(doc.createElement('div'));
    const { onDismiss } = layer({ element });
    const key = new (defined(doc.defaultView, 'the frame window').KeyboardEvent)('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    doc.body.dispatchEvent(key);
    expect(onDismiss).toHaveBeenCalledWith('escape-key', key);
    // Escape in the page doesn't reach a layer in another document.
    onDismiss.mockClear();
    expect(pressEscape().defaultPrevented).toBe(false);
    pointer('pointerdown', doc.body.appendChild(doc.createElement('p')));
    await frame();
    expect(onDismiss).toHaveBeenCalledWith('outside-press', expect.anything());
  });

  it('focus going into an iframe outside it closes it as an outside press (Ark same-origin frames)', async () => {
    const iframe = document.body.appendChild(document.createElement('iframe'));
    const tooltip = layer({ preset: 'tooltip' });
    const { onDismiss } = layer();
    iframe.focus();
    window.dispatchEvent(new FocusEvent('blur'));
    await new Promise(resolve => setTimeout(resolve));
    expect(onDismiss).toHaveBeenCalledWith('outside-press', expect.any(FocusEvent));
    expect(tooltip.onDismiss).not.toHaveBeenCalled();
  });

  it('an iframe inside the content is inside: focus going into it keeps it open', async () => {
    const { element, onDismiss } = layer();
    const iframe = element.appendChild(document.createElement('iframe'));
    iframe.focus();
    window.dispatchEvent(new FocusEvent('blur'));
    await new Promise(resolve => setTimeout(resolve));
    expect(onDismiss).not.toHaveBeenCalled();
  });

  // UI SDK reads the focus of the layer's own document: focus going into the iframe a layer is
  // open in is a press there, which that document's own listeners judge.
  it('focus going into the iframe a layer is open in keeps that layer open', async () => {
    const iframe = document.body.appendChild(document.createElement('iframe'));
    const doc = defined(iframe.contentDocument, 'the frame document');
    const element = doc.body.appendChild(doc.createElement('div'));
    const { onDismiss } = layer({ element });
    iframe.focus();
    window.dispatchEvent(new FocusEvent('blur'));
    await new Promise(resolve => setTimeout(resolve));
    expect(onDismiss).not.toHaveBeenCalled();
  });
});

// K8 (UI SDK f29cbc41, 139307b4): the content hears Escape before its ancestors; a layer may decline.
describe('layers: Escape routing', () => {
  it('takesEscape false passes the key to the layer below', () => {
    const below = layer();
    const above = layer({ takesEscape: () => false });
    pressEscape();
    expect(above.onDismiss).not.toHaveBeenCalled();
    expect(below.onDismiss).toHaveBeenCalledWith('escape-key', expect.any(KeyboardEvent));
  });

  it('an inner handler that prevents Escape wins over the layer', () => {
    const { element, onDismiss } = layer();
    const field = element.appendChild(document.createElement('input'));
    field.addEventListener('keydown', event => event.preventDefault());
    field.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('escapeLayer takes the key on the content, before an ancestor hears it', () => {
    const ancestor = document.body.appendChild(document.createElement('div'));
    const { element, onDismiss } = layer({
      element: ancestor.appendChild(document.createElement('div')),
    });
    element.addEventListener('keydown', event => escapeLayer(element, event));
    const heard = rs.fn();
    ancestor.addEventListener('keydown', event => heard(event.defaultPrevented));
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledWith(true);
  });

  it('escapeLayer on a layer that is not the top one leaves the key to the document', () => {
    const below = layer();
    const above = layer();
    below.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    escapeLayer(below.element, new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    expect(below.onDismiss).not.toHaveBeenCalled();
    expect(above.onDismiss).toHaveBeenCalledTimes(1);
  });
});

describe("layers: outsidePress 'click'", () => {
  it('dismisses once the press is released outside, not at pointerdown', async () => {
    const { onDismiss } = layer({ outsidePress: 'click' });
    const outside = document.body.appendChild(document.createElement('p'));
    pointer('pointerdown', outside);
    await frame();
    expect(onDismiss).not.toHaveBeenCalled();
    pointer('pointerup', outside);
    expect(onDismiss).toHaveBeenCalledWith('outside-press', expect.any(PointerEvent));
  });

  it('a press dragged out of the content and released inside it keeps it open', async () => {
    const { element, onDismiss } = layer({ outsidePress: 'click' });
    pointer('pointerdown', document.body.appendChild(document.createElement('p')));
    pointer('pointerup', element);
    await frame();
    expect(onDismiss).not.toHaveBeenCalled();
  });
});

// UI SDK ae79760a (`tests/specs/{popover,menu}.spec.ts`), on the layer stack.
describe("Android's back gesture (UI SDK)", () => {
  let undo: () => void = () => undefined;
  afterEach(() => {
    undo();
    rs.restoreAllMocks();
  });

  it('closes the top layer with reason back', () => {
    undo = emulateAndroidBack();
    const { onDismiss } = layer({ owner: 'popover' });
    expect(openCloseWatchers()).toBe(1);
    pressBack();
    expect(onDismiss).toHaveBeenCalledWith('back', expect.any(Event));
  });

  it('a layer closed another way leaves Back to the page', () => {
    undo = emulateAndroidBack();
    const { handle } = layer({ owner: 'popover' });
    handle.remove();
    expect(openCloseWatchers()).toBe(0);
  });

  it('a layer that stays open keeps Back while there is an activation to spend', () => {
    undo = emulateAndroidBack();
    const { onDismiss } = layer({ owner: 'dialog', preset: 'dialog' });
    pressBack({ cancelable: true });
    expect(onDismiss).toHaveBeenCalledWith('back', expect.any(Event));
    expect(openCloseWatchers()).toBe(1);
    pressBack({ cancelable: false });
    expect(openCloseWatchers()).toBe(0);
  });

  it('nested layers asked together: only the top one closes, the one below watches again', async () => {
    undo = emulateAndroidBack();
    const menu = layer({ owner: 'menu' });
    const submenu = layer({ owner: 'menu', parent: menu.handle });
    submenu.onDismiss.mockImplementation(() => submenu.handle.remove());
    pressBack({ watchers: 2 });
    expect(submenu.onDismiss).toHaveBeenCalledWith('back', expect.any(Event));
    expect(menu.onDismiss).not.toHaveBeenCalled();
    await new Promise(resolve => setTimeout(resolve));
    expect(openCloseWatchers()).toBe(1);
    pressBack();
    expect(menu.onDismiss).toHaveBeenCalledWith('back', expect.any(Event));
  });

  it('ignores the close request of an Escape a layer just took', () => {
    undo = emulateAndroidBack();
    const { onDismiss } = layer({ owner: 'popover' });
    pressEscape();
    pressBack({ cancelable: true });
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenLastCalledWith('escape-key', expect.any(KeyboardEvent));
  });

  it('only on Android, and not for a hover card, a trigger menu, a tooltip or closeWatcher false', () => {
    undo = emulateAndroidBack();
    layer({ owner: 'hover-card' });
    layer({ owner: 'trigger-menu' });
    layer({ owner: 'tooltip', preset: 'tooltip' });
    layer({ owner: 'popover', closeWatcher: false });
    expect(openCloseWatchers()).toBe(0);
    rs.restoreAllMocks();
    layer({ owner: 'popover' });
    expect(openCloseWatchers()).toBe(0);
  });
});
