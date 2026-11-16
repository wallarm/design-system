import { afterEach, describe, expect, it, rs } from '@rstest/core';
import { type Layer, type LayerOptions, layerShared, pushLayer, topLayer } from './layers';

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
    expect(b.onDismiss).toHaveBeenCalledWith('escape', event);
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
    expect(b.onDismiss).toHaveBeenCalledWith('focus-outside', expect.any(FocusEvent));
    expect(a.onDismiss).toHaveBeenCalledWith('focus-outside', expect.any(FocusEvent));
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
    expect(a.onDismiss).toHaveBeenCalledWith('escape', expect.any(KeyboardEvent));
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
