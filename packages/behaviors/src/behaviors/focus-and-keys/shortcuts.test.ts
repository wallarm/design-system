// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// From `packages/core/test/{shortcuts,shortcut-keys,shortcut-repeat,shortcut-escape-layer}.test.ts`
// (the matching cases live in `shortcut.test.ts`); popups go through our `pushLayer`. The cases
// after the ported ones are ours.
import { afterEach, beforeEach, describe, expect, it, rs } from '@rstest/core';
import { defined, ofType } from '../../tests/dom';
import { type Layer, pushLayer } from '../popups-and-layers/layers';
import { ariaKeyshortcuts, formatShortcut, hasCommandModifier, setPlatform } from './shortcut';
import {
  createShortcuts,
  isShortcutAllowed,
  isTypingIn,
  shortcutOrder,
  shortcuts,
} from './shortcuts';

const noop = () => undefined;

// Shortcut text without its left-to-right isolate.
const plain = (text: string) => text.replace(/[⁦⁩]/g, '');

const press = (target: Element, init: KeyboardEventInit) => {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

const field = () => document.body.appendChild(document.createElement('input'));

const layers: Layer[] = [];
// Registrations in the shared `shortcuts`, undone after each case even when it fails.
const registered: (() => void)[] = [];

beforeEach(() => {
  setPlatform('other');
});

afterEach(() => {
  for (const layer of layers.splice(0)) layer.remove();
  for (const off of registered.splice(0)) off();
  document.body.replaceChildren();
  rs.restoreAllMocks();
});

describe('formatting shortcuts', () => {
  it('Apple platforms order modifiers as Control, Option, Shift, Command', () => {
    expect(plain(formatShortcut('mod+shift+o', true))).toBe('⇧⌘O');
    expect(plain(formatShortcut('shift+mod+o', true))).toBe('⇧⌘O');
    expect(plain(formatShortcut('mod+alt+i', true))).toBe('⌥⌘I');
    expect(plain(formatShortcut('mod+ctrl+f', true))).toBe('⌃⌘F');
    expect(plain(formatShortcut('shift+alt+ctrl+mod+k', true))).toBe('⌃⌥⇧⌘K');
    expect(plain(formatShortcut('mod+shift+o', false))).toBe('Ctrl+Shift+O');
  });

  it('Apple platforms show glyphs', () => {
    expect(plain(formatShortcut('mod+shift+n', true))).toBe('⇧⌘N');
    expect(plain(formatShortcut('mod+n', true))).toBe('⌘N');
    expect(plain(formatShortcut('alt+n', true))).toBe('⌥N');
    expect(plain(formatShortcut('mod+backspace', true))).toBe('⌘⌫');
    expect(plain(formatShortcut('delete', true))).toBe('⌦');
    expect(plain(formatShortcut('shift+enter', true))).toBe('⇧↩');
    expect(plain(formatShortcut('esc', true))).toBe('⎋');
    expect(plain(formatShortcut('ctrl+tab', true))).toBe('⌃⇥');
    expect(plain(formatShortcut('alt+up', true))).toBe('⌥↑');
    expect(plain(formatShortcut('mod+down', true))).toBe('⌘↓');
    expect(plain(formatShortcut('mod+left', true))).toBe('⌘←');
    expect(plain(formatShortcut('mod+right', true))).toBe('⌘→');
    expect(plain(formatShortcut('ctrl+space', true))).toBe('⌃␣');
  });

  it('other platforms show readable names', () => {
    expect(plain(formatShortcut('mod+n', false))).toBe('Ctrl+N');
    expect(plain(formatShortcut('mod+backspace', false))).toBe('Ctrl+Backspace');
    expect(plain(formatShortcut('delete', false))).toBe('Del');
    expect(plain(formatShortcut('shift+enter', false))).toBe('Shift+Enter');
    expect(plain(formatShortcut('esc', false))).toBe('Esc');
    expect(plain(formatShortcut('ctrl+tab', false))).toBe('Ctrl+Tab');
    expect(plain(formatShortcut('alt+up', false))).toBe('Alt+Up');
    expect(plain(formatShortcut('ctrl+space', false))).toBe('Ctrl+Space');
  });

  it("the text is isolated left to right, so right-to-left layouts don't reorder it", () => {
    expect(formatShortcut('mod+n', true)).toBe('⁦⌘N⁩');
    expect(formatShortcut('mod+n', false)).toBe('⁦Ctrl+N⁩');
  });

  it('aria-keyshortcuts uses standard key names', () => {
    expect(ariaKeyshortcuts('mod+backspace', true)).toBe('Meta+Backspace');
    expect(ariaKeyshortcuts('option+esc', false)).toBe('Alt+Escape');
    expect(ariaKeyshortcuts('cmd+up', false)).toBe('Meta+ArrowUp');
    expect(ariaKeyshortcuts('shift+space', true)).toBe('Shift+Space');
  });

  it('a shortcut with no keys formats as nothing', () => {
    for (const apple of [true, false]) {
      expect(formatShortcut('', apple)).toBe('');
      expect(ariaKeyshortcuts('', apple)).toBe('');
    }
  });
});

describe('the shortcut manager', () => {
  it("a page shortcut runs until a modal opens, and a modal's own shortcut keeps running", () => {
    expect(isShortcutAllowed(0, undefined)).toBe(true);
    expect(isShortcutAllowed(0, 3)).toBe(false);
    expect(isShortcutAllowed(3, 3)).toBe(true);
    expect(isShortcutAllowed(4, 3)).toBe(true);
    expect(isShortcutAllowed(2, 3)).toBe(false);
  });

  it('a shortcut of a closed popup never runs', () => {
    expect(isShortcutAllowed(null, undefined)).toBe(false);
    const gone = document.createElement('div');
    expect(shortcutOrder(gone, () => ({ order: 2 }))).toBe(null);
    expect(
      shortcutOrder(
        () => null,
        () => ({ order: 2 }),
      ),
    ).toBe(null);
  });

  it("a shortcut takes the order of the layer its element is in, or the page's", () => {
    const el = document.body.appendChild(document.createElement('div'));
    expect(shortcutOrder(undefined, () => ({ order: 5 }))).toBe(0);
    expect(shortcutOrder(el, () => ({ order: 5 }))).toBe(5);
    expect(
      shortcutOrder(
        () => el,
        () => undefined,
      ),
    ).toBe(0);
    el.remove();
  });

  // R303: the registry passes no `inPopup` check, since closed lab contents unmount; this becomes
  // live once a primitive keeps closed content mounted (keepMounted, R257a).
  it.skip("a shortcut that belongs to a closed popup still in the page doesn't run", noop);

  it("shortcuts with Command, Control or Option run in text fields, plain keys don't", () => {
    expect(hasCommandModifier('mod+k')).toBe(true);
    expect(hasCommandModifier('alt+n')).toBe(true);
    expect(hasCommandModifier('ctrl+shift+p')).toBe(true);
    expect(hasCommandModifier('/')).toBe(false);
    expect(hasCommandModifier('shift+g')).toBe(false);
  });

  it("text fields take letters, other controls don't", () => {
    const input = (type: string) => Object.assign(document.createElement('input'), { type });
    expect(isTypingIn(input('text'))).toBe(true);
    expect(isTypingIn(input('search'))).toBe(true);
    expect(isTypingIn(input('checkbox'))).toBe(false);
    expect(isTypingIn(document.createElement('textarea'))).toBe(true);
    // jsdom has no `isContentEditable`: the element says it is, as a browser's would.
    const editable = document.createElement('div');
    Object.defineProperty(editable, 'isContentEditable', { value: true });
    expect(isTypingIn(editable)).toBe(true);
    expect(isTypingIn(document.createElement('button'))).toBe(false);
    expect(isTypingIn(null)).toBe(false);
  });

  it('list() describes what would run now, formatted for the platform', () => {
    const set = createShortcuts();
    const off = set.register('mod+k', noop, { description: 'Search' });
    set.register('mod+s', noop, { scope: 'editor' });
    set.register('g', noop, { when: () => false });
    expect(set.list().map(({ keys }) => keys)).toEqual(['mod+k']);
    const [search] = set.list();
    expect(search?.description).toBe('Search');
    expect(search?.ariaKeyshortcuts).toMatch(/^(Meta|Control)\+K$/);
    expect(plain(search?.hint ?? '')).toMatch(/^(⌘K|Ctrl\+K)$/);
    set.setScope('editor', true);
    expect(set.isScopeActive('editor')).toBe(true);
    expect(set.list().map(({ keys }) => keys)).toEqual(['mod+k', 'mod+s']);
    off();
    expect(set.list().map(({ keys }) => keys)).toEqual(['mod+s']);
    set.destroy();
    expect(set.list()).toEqual([]);
  });

  it('registering the same keys twice in one scope warns', () => {
    const set = createShortcuts();
    const warn = rs.spyOn(console, 'warn').mockImplementation(noop);
    set.register('mod+k', noop);
    set.register('Meta+K', noop, { scope: 'other' });
    expect(warn).not.toHaveBeenCalled();
    set.register('mod+k', noop);
    expect(warn).toHaveBeenCalledTimes(1);
    set.destroy();
  });

  it("the same keys registered with a condition don't warn, since the condition picks one", () => {
    const set = createShortcuts();
    const warn = rs.spyOn(console, 'warn').mockImplementation(noop);
    set.register('mod+k', noop);
    set.register('mod+k', noop, { when: () => true });
    expect(warn).not.toHaveBeenCalled();
    set.destroy();
  });
});

describe('several keys for one shortcut', () => {
  it('one registration runs for each of its shortcuts', () => {
    const set = createShortcuts();
    const redo = rs.fn();
    set.register('ctrl+shift+z ctrl+y', redo);
    press(document.body, { key: 'z', code: 'KeyZ', ctrlKey: true, shiftKey: true });
    press(document.body, { key: 'y', code: 'KeyY', ctrlKey: true });
    press(document.body, { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(redo).toHaveBeenCalledTimes(2);
    set.destroy();
  });

  it('a hint shows the first of several shortcuts, and aria-keyshortcuts lists them all', () => {
    const text = formatShortcut('mod+shift+z mod+y', false);
    expect(plain(text)).toBe('Ctrl+Shift+Z');
    expect(ariaKeyshortcuts('mod+shift+z mod+y', false)).toBe('Control+Shift+Z Control+Y');
    expect(plain(formatShortcut(' mod+y', false))).toBe('Ctrl+Y');
    expect(ariaKeyshortcuts('mod+z\n  mod+y ', false)).toBe('Control+Z Control+Y');
    const set = createShortcuts();
    set.register('delete backspace', noop, { description: 'Delete' });
    expect(set.list()[0]).toMatchObject({
      keys: 'delete backspace',
      ariaKeyshortcuts: 'Delete Backspace',
    });
    set.destroy();
  });

  it('of several shortcuts, only the ones with Command, Control or Option run in a text field', () => {
    const set = createShortcuts();
    const find = rs.fn();
    set.register('/ ctrl+f', find);
    const input = field();
    expect(press(input, { key: '/', code: 'Slash' })).toBe(false);
    expect(press(input, { key: 'f', code: 'KeyF', ctrlKey: true })).toBe(true);
    expect(find).toHaveBeenCalledTimes(1);
    set.destroy();
  });

  it('allowInInput false keeps a shortcut with Control out of text fields', () => {
    const set = createShortcuts();
    const undo = rs.fn();
    set.register('ctrl+z', undo, { allowInInput: false });
    expect(press(field(), { key: 'z', code: 'KeyZ', ctrlKey: true })).toBe(false);
    expect(undo).not.toHaveBeenCalled();
    expect(press(document.body, { key: 'z', code: 'KeyZ', ctrlKey: true })).toBe(true);
    expect(undo).toHaveBeenCalledTimes(1);
    set.destroy();
  });

  it("allowInInput modifier is the default: Control runs in a text field and a plain key doesn't", () => {
    const set = createShortcuts();
    const save = rs.fn();
    const next = rs.fn();
    set.register('ctrl+s', save, { allowInInput: 'modifier' });
    set.register('j', next, { allowInInput: 'modifier' });
    const input = field();
    press(input, { key: 's', code: 'KeyS', ctrlKey: true });
    press(input, { key: 'j', code: 'KeyJ' });
    expect(save).toHaveBeenCalledTimes(1);
    expect(next).not.toHaveBeenCalled();
    set.destroy();
  });

  it('the same shortcut in two registrations warns, in whichever place each lists it', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(noop);
    const set = createShortcuts();
    set.register('delete backspace', noop);
    set.register('mod+d', noop);
    expect(warn).not.toHaveBeenCalled();
    set.register('backspace', noop);
    expect(warn).toHaveBeenCalledTimes(1);
    set.destroy();
  });
});

describe('held keys', () => {
  const hold = (repeat: boolean) => press(document.body, { key: 'j', code: 'KeyJ', repeat });

  it('a held key runs only a shortcut that opts into repeat', () => {
    const set = createShortcuts();
    const once = rs.fn();
    const off = set.register('j', once);
    hold(false);
    expect(hold(true)).toBe(false);
    expect(once).toHaveBeenCalledTimes(1);
    off();
    const held = rs.fn();
    set.register('j', held, { repeat: true });
    hold(false);
    expect(hold(true)).toBe(true);
    expect(held).toHaveBeenCalledTimes(2);
    set.destroy();
  });

  it("a held key doesn't fall through to an older shortcut that the newer one replaced", () => {
    const set = createShortcuts();
    const older = rs.fn();
    const newer = rs.fn();
    set.register('j', older, { repeat: true });
    set.register('j', newer, { when: () => true });
    hold(false);
    expect(hold(true)).toBe(false);
    hold(true);
    expect(newer).toHaveBeenCalledTimes(1);
    expect(older).not.toHaveBeenCalled();
    set.destroy();
  });
});

describe('Escape and layers', () => {
  it('Escape goes to an open layer before a page shortcut that listened first', () => {
    const set = createShortcuts();
    const shortcut = rs.fn();
    const off = set.register('escape', shortcut);
    const onDismiss = rs.fn();
    const element = document.body.appendChild(document.createElement('div'));
    const layer = pushLayer({ preset: 'popover', element, onDismiss });
    layers.push(layer);
    press(document.body, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(shortcut).not.toHaveBeenCalled();
    layer.remove();
    press(document.body, { key: 'Escape' });
    expect(shortcut).toHaveBeenCalledOnce();
    off();
  });
});

describe('the shared registry', () => {
  const ctrl = (key: string) =>
    press(document.body, { key, code: `Key${key.toUpperCase()}`, ctrlKey: true });

  it("two copies share one registry, and a page shortcut pauses under the other copy's modal", async () => {
    rs.resetModules();
    const copy: typeof import('./shortcuts') = await import('./shortcuts');
    const copyLayers: typeof import('../popups-and-layers/layers') = await import(
      '../popups-and-layers/layers'
    );
    expect(copy.shortcuts).toBe(shortcuts);
    expect(copy.createShortcuts).not.toBe(createShortcuts);

    const search = rs.fn();
    const save = rs.fn();
    registered.push(shortcuts.register('mod+k', search));
    const element = document.body.appendChild(document.createElement('div'));
    const inside = element.appendChild(document.createElement('button'));
    const dialog = copyLayers.pushLayer({
      preset: 'dialog',
      modal: () => true,
      element,
      onDismiss: noop,
    });
    layers.push(dialog);
    registered.push(copy.registerShortcut('mod+s', save, { layer: inside }));

    expect(ctrl('k')).toBe(false);
    expect(search).not.toHaveBeenCalled();
    expect(ctrl('s')).toBe(true);
    expect(save).toHaveBeenCalledOnce();
    expect(copy.shortcuts.list()).toEqual(shortcuts.list());

    dialog.remove();
    expect(ctrl('k')).toBe(true);
    expect(search).toHaveBeenCalledOnce();
    expect(copy.shortcuts.list()).toEqual(shortcuts.list());
  });

  it('a letter shortcut stays quiet while typing in a field, mod+k still runs', () => {
    const next = rs.fn();
    const search = rs.fn();
    registered.push(shortcuts.register('j', next), shortcuts.register('mod+k', search));
    const input = field();
    input.focus();
    expect(press(input, { key: 'j', code: 'KeyJ' })).toBe(false);
    expect(next).not.toHaveBeenCalled();
    expect(press(input, { key: 'k', code: 'KeyK', ctrlKey: true })).toBe(true);
    expect(search).toHaveBeenCalledOnce();
  });

  it('a duplicate in one scope warns WDS-B060 and the newest wins', () => {
    const warn = rs.spyOn(console, 'warn').mockImplementation(noop);
    const older = rs.fn();
    const newer = rs.fn();
    registered.push(shortcuts.register('mod+k', older), shortcuts.register('mod+k', newer));
    expect(warn).toHaveBeenCalledOnce();
    expect(String(warn.mock.calls[0]?.[0])).toContain('WDS-B060');
    ctrl('k');
    expect(newer).toHaveBeenCalledOnce();
    expect(older).not.toHaveBeenCalled();
  });

  it('list reports owner', () => {
    registered.push(shortcuts.register('?', noop, { owner: 'help' }));
    expect(shortcuts.list()[0]?.owner).toBe('help');
  });

  it('formatShortcut puts Apple modifiers in order', () => {
    expect(plain(formatShortcut('shift+mod+k', true))).toBe('⇧⌘K');
    expect(plain(formatShortcut('mod+shift+z mod+y', false))).toBe('Ctrl+Shift+Z');
  });
});

// Ours: key sequences, after the DS NavRail's `useShortcut` (`['g', 'd']`, a 1 s timeout).
describe('key sequences', () => {
  const key = (k: string, init: KeyboardEventInit = {}) =>
    press(document.body, { key: k, code: `Key${k.toUpperCase()}`, ...init });

  it('runs on each key in order, marking every step handled', () => {
    const set = createShortcuts();
    const go = rs.fn();
    set.register('g then d', go);
    expect(key('g')).toBe(true);
    expect(go).not.toHaveBeenCalled();
    expect(key('d')).toBe(true);
    expect(go).toHaveBeenCalledTimes(1);
    // A lone second key is not a step.
    expect(key('d')).toBe(false);
    expect(go).toHaveBeenCalledTimes(1);
    set.destroy();
  });

  it('another key, a modifier or the timeout starts over', () => {
    rs.useFakeTimers();
    const set = createShortcuts();
    const go = rs.fn();
    set.register('g then d', go);
    key('g');
    key('x');
    key('d');
    key('g');
    key('d', { ctrlKey: true });
    key('g');
    rs.advanceTimersByTime(1001);
    key('d');
    expect(go).not.toHaveBeenCalled();
    key('g');
    rs.advanceTimersByTime(900);
    key('d');
    expect(go).toHaveBeenCalledTimes(1);
    set.destroy();
    rs.useRealTimers();
  });

  it('sequences sharing a first key each go their own way, and a text field keeps its letters', () => {
    const set = createShortcuts();
    const dashboard = rs.fn();
    const settings = rs.fn();
    set.register('g then d', dashboard);
    set.register('g then s', settings);
    key('g');
    key('s');
    expect(settings).toHaveBeenCalledTimes(1);
    expect(dashboard).not.toHaveBeenCalled();
    const input = field();
    expect(press(input, { key: 'g', code: 'KeyG' })).toBe(false);
    expect(press(input, { key: 'd', code: 'KeyD' })).toBe(false);
    expect(dashboard).not.toHaveBeenCalled();
    set.destroy();
  });

  it('mixes with single shortcuts, and list() hints each key', () => {
    const set = createShortcuts();
    const go = rs.fn();
    set.register('g then d ctrl+d', go, { description: 'Dashboard' });
    press(document.body, { key: 'd', code: 'KeyD', ctrlKey: true });
    expect(go).toHaveBeenCalledTimes(1);
    expect(set.list()[0]).toMatchObject({ ariaKeyshortcuts: 'Control+D' });
    set.destroy();
    const only = createShortcuts();
    only.register('g then d', go);
    expect(plain(only.list()[0]?.hint ?? '')).toBe('G then D');
    expect(only.list()[0]?.ariaKeyshortcuts).toBe('');
    only.destroy();
  });
});

// From `packages/core/test/shortcut-iframe.test.ts` (c615d15f); the popup goes through our `pushLayer`.
describe('shortcuts in an iframe', () => {
  const pressIn = (target: Element, key = 'k') => {
    const view = defined(target.ownerDocument.defaultView, 'the window');
    target.dispatchEvent(
      new view.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
  };
  const frameButton = () => {
    const frame = document.body.appendChild(document.createElement('iframe'));
    const doc = defined(frame.contentDocument, 'the frame document');
    return doc.body.appendChild(doc.createElement('button'));
  };

  it("a shortcut whose element is in an iframe hears the keys pressed there, and not the page's", () => {
    const trigger = frameButton();
    const set = createShortcuts();
    const handler = rs.fn();
    const off = set.register('k', handler, { layer: trigger });
    pressIn(trigger);
    expect(handler).toHaveBeenCalledOnce();
    pressIn(document.body);
    expect(handler).toHaveBeenCalledOnce();
    off();
    pressIn(trigger);
    expect(handler).toHaveBeenCalledOnce();
    set.destroy();
  });

  it("a page shortcut doesn't hear keys pressed in an iframe", () => {
    const trigger = frameButton();
    const set = createShortcuts();
    const page = rs.fn();
    set.register('k', page);
    set.register('j', noop, { layer: trigger });
    pressIn(trigger);
    expect(page).not.toHaveBeenCalled();
    pressIn(document.body);
    expect(page).toHaveBeenCalledOnce();
    set.destroy();
  });

  it('in an iframe, Escape closes a popup opened there before a shortcut that listened first', () => {
    const trigger = frameButton();
    const doc = trigger.ownerDocument;
    const set = createShortcuts();
    const shortcut = rs.fn();
    set.register('escape', shortcut, { layer: trigger });
    const popup = doc.body.appendChild(doc.createElement('div'));
    const onDismiss = rs.fn();
    const layer = pushLayer({ preset: 'popover', element: popup, onDismiss });
    layers.push(layer);
    pressIn(popup, 'Escape');
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(shortcut).not.toHaveBeenCalled();
    layer.remove();
    pressIn(trigger, 'Escape');
    expect(shortcut).toHaveBeenCalledOnce();
    set.destroy();
  });

  it("an iframe's key listener stays while one of its shortcuts is left, and goes with the last", () => {
    const trigger = frameButton();
    const doc = trigger.ownerDocument;
    const add = rs.spyOn(doc, 'addEventListener');
    const remove = rs.spyOn(doc, 'removeEventListener');
    const set = createShortcuts();
    const first = rs.fn();
    const second = rs.fn();
    const offFirst = set.register('k', first, { layer: trigger });
    const offSecond = set.register('j', second, { layer: () => trigger });
    expect(add.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
    offFirst();
    expect(remove).not.toHaveBeenCalled();
    pressIn(trigger, 'j');
    expect(second).toHaveBeenCalledOnce();
    offSecond();
    expect(remove.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
    pressIn(trigger, 'j');
    expect(second).toHaveBeenCalledOnce();
    set.destroy();
  });
});

// UI SDK 9d8eb4d8 (packages/core/test/shortcut-activates-control.test.ts).
describe('a key that activates the focused control', () => {
  const control = (html: string) => {
    document.body.innerHTML = html;
    return ofType(document.body.firstElementChild, Element);
  };
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('Enter and Space on a button stay with the button', () => {
    const set = createShortcuts();
    const enter = rs.fn();
    const space = rs.fn();
    set.register('enter', enter);
    set.register('space', space);
    const button = control(`<button type="button">Save</button>`);
    expect(press(button, { key: 'Enter' })).toBe(false);
    expect(press(button, { key: ' ' })).toBe(false);
    expect(enter).not.toHaveBeenCalled();
    expect(space).not.toHaveBeenCalled();
    set.destroy();
  });

  it("Enter on a link and Space on a checkbox stay with them, other keys don't", () => {
    const set = createShortcuts();
    const enter = rs.fn();
    const space = rs.fn();
    set.register('enter', enter);
    set.register('space', space);
    const link = control(`<a href="#next">Next</a>`);
    expect(press(link, { key: 'Enter' })).toBe(false);
    expect(press(link, { key: ' ' })).toBe(true);
    const checkbox = control(`<input type="checkbox" />`);
    expect(press(checkbox, { key: ' ' })).toBe(false);
    expect(press(checkbox, { key: 'Enter' })).toBe(true);
    expect(enter).toHaveBeenCalledTimes(1);
    expect(space).toHaveBeenCalledTimes(1);
    set.destroy();
  });

  it('a shortcut with Command or Control still runs from a button', () => {
    const set = createShortcuts();
    const send = rs.fn();
    set.register('ctrl+enter', send);
    const button = control(`<button type="button">Save</button>`);
    expect(press(button, { key: 'Enter', ctrlKey: true })).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    set.destroy();
  });

  it('Enter on the page runs its shortcut', () => {
    const set = createShortcuts();
    const enter = rs.fn();
    set.register('enter', enter);
    expect(press(document.body, { key: 'Enter' })).toBe(true);
    expect(enter).toHaveBeenCalledTimes(1);
    set.destroy();
  });
});
