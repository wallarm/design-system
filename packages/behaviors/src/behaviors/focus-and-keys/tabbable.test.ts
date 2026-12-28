// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The `bindTabStop` cases come from `packages/core/test/tab-stop.test.ts`; the rest pin the
// kernel's use of the port.
import { afterEach, describe, expect, it } from '@rstest/core';

import { ofType, query } from '../../tests/dom';
import { inertOutside } from '../popups-and-layers/modal';
import {
  bindTabStop,
  initialFocus,
  isFocusable,
  isTabbable,
  nextTabbable,
  positiveTabStops,
  radioGroup,
  tabbables,
} from './tabbable';

afterEach(() => document.body.replaceChildren());

const flush = () => new Promise(resolve => setTimeout(resolve));

function render(markup: string) {
  document.body.innerHTML = markup;
}
// Renders `markup` and returns its `#region`.
function renderRegion(markup: string) {
  render(markup);
  return query(document, '#region', HTMLElement);
}
const ids = (els: readonly Element[]) => els.map(el => el.id);
const byId = (id: string) => ofType(document.getElementById(id), HTMLElement, `#${id}`);

describe('bindTabStop (UI SDK tab-stop.test.ts)', () => {
  it('a region whose only controls are inert is a tab stop until they stop being inert', async () => {
    const region = renderRegion('<div id="region"><div inert><button>Play</button></div></div>');
    const { stop } = bindTabStop(region, () => true);
    expect(region.getAttribute('tabindex')).toBe('0');
    region.querySelector('[inert]')?.removeAttribute('inert');
    await flush();
    expect(region.hasAttribute('tabindex')).toBe(false);
    region.querySelector('div')?.setAttribute('inert', '');
    await flush();
    expect(region.getAttribute('tabindex')).toBe('0');
    stop();
  });

  it('a region inside inert content keeps counting its controls', () => {
    const region = renderRegion('<div inert><div id="region"><button>Play</button></div></div>');
    const { stop } = bindTabStop(region, () => true);
    expect(region.hasAttribute('tabindex')).toBe(false);
    stop();
  });

  it('adds tabindex=0 while wanted and empty, removes it when something focusable appears', async () => {
    const region = renderRegion('<div id="region"><p>Text</p></div>');
    let wanted = false;
    const { check, stop } = bindTabStop(region, () => wanted);
    expect(region.hasAttribute('tabindex')).toBe(false);
    wanted = true;
    check();
    expect(region.getAttribute('tabindex')).toBe('0');
    region.append(document.createElement('button'));
    await flush();
    expect(region.hasAttribute('tabindex')).toBe(false);
    stop();
  });

  it('keeps an authored tabindex', () => {
    const region = renderRegion('<div id="region" tabindex="-1"></div>');
    const { stop } = bindTabStop(region, () => true);
    expect(region.getAttribute('tabindex')).toBe('-1');
    stop();
  });

  it('skipWhenHolding leaves a region holding controls out of the tab order', () => {
    const region = renderRegion('<div id="region"><button>Play</button></div>');
    const { stop } = bindTabStop(region, () => true, { skipWhenHolding: true });
    expect(region.getAttribute('tabindex')).toBe('-1');
    stop();
  });

  // From 4a222ce7 (`scroll-area-tab-stop.test.ts`); the scroll area binds its viewport this way.
  it("a viewport that doesn't scroll leaves the tab order, so a browser can't make it a stop", () => {
    const region = renderRegion('<div id="region"><p>Line</p></div>');
    let scrollable = false;
    const { check, stop } = bindTabStop(region, () => scrollable, { skipWhenUnwanted: true });
    expect(region.getAttribute('tabindex')).toBe('-1');
    scrollable = true;
    check();
    expect(region.getAttribute('tabindex')).toBe('0');
    stop();
  });

  it('skipWhenUnwanted read as a function follows it at each check', () => {
    const region = renderRegion('<div id="region"><p>Line</p></div>');
    let skip = true;
    const { check, stop } = bindTabStop(region, () => false, { skipWhenUnwanted: () => skip });
    expect(region.getAttribute('tabindex')).toBe('-1');
    skip = false;
    check();
    expect(region.hasAttribute('tabindex')).toBe(false);
    stop();
  });
});

// UI SDK `test/modal-live-region-tab-stop.test.ts` (4f7198c4), through the `inert` attribute.
describe('bindTabStop behind a modal (UI SDK)', () => {
  it('a scroller kept for its live region leaves the tab order behind a modal, and comes back', async () => {
    render(
      '<div id="region"><button>Open</button><p>Text</p><span role="status">Copied</span></div><div id="dialog"><input /></div>',
    );
    const viewport = byId('region');
    const { stop } = bindTabStop(viewport, () => true, { skipWhenUnwanted: true });
    expect(viewport.hasAttribute('tabindex')).toBe(false);
    const release = inertOutside([byId('dialog')]);
    await flush();
    expect(viewport.hasAttribute('inert')).toBe(false);
    expect(viewport.querySelector('button')?.hasAttribute('inert')).toBe(true);
    expect(viewport.getAttribute('tabindex')).toBe('-1');
    release();
    await flush();
    expect(viewport.hasAttribute('tabindex')).toBe(false);
    stop();
  });

  it('content the page makes inert while a modal holds it counts once the modal closes', async () => {
    render(
      '<div id="region"><button>Open</button><span role="status">Copied</span></div><div id="dialog"><input /></div>',
    );
    const viewport = byId('region');
    const { stop } = bindTabStop(viewport, () => true);
    const release = inertOutside([byId('dialog')]);
    await flush();
    viewport.querySelector('button')?.setAttribute('inert', '');
    await flush();
    release();
    await flush();
    expect(viewport.querySelector('button')?.hasAttribute('inert')).toBe(true);
    expect(viewport.getAttribute('tabindex')).toBe('0');
    stop();
  });
});

describe('tabbables', () => {
  it('skips hidden, inert, disabled, tabindex=-1 and hidden inputs', () => {
    render(`
      <button id="a"></button>
      <div hidden><button id="hidden"></button></div>
      <div inert><button id="inert"></button></div>
      <button id="disabled" disabled></button>
      <fieldset disabled><input id="in-fieldset" /></fieldset>
      <button id="negative" tabindex="-1"></button>
      <input type="hidden" id="hidden-input" />
      <a id="no-href"></a>
      <a id="link" href="#"></a>`);
    expect(ids(tabbables(document.body))).toEqual(['a', 'link']);
  });

  it('takes contenteditable, summary and a tabindex=0 element', () => {
    render(`
      <div id="edit" contenteditable="true"></div>
      <div contenteditable="false" id="not-edit"></div>
      <details><summary id="summary">More</summary><p>Body</p></details>
      <span id="span" tabindex="0"></span>`);
    // jsdom reports tabIndex -1 for a contenteditable element; browsers report 0.
    for (const id of ['edit', 'not-edit']) {
      Object.defineProperty(byId(id), 'tabIndex', { value: 0 });
    }
    expect(ids(tabbables(document.body))).toEqual(['edit', 'summary', 'span']);
  });

  it('gives a radio group one stop: the checked radio, else the first', () => {
    render(`
      <input type="radio" name="size" id="s1" /><input type="radio" name="size" id="s2" checked />
      <input type="radio" name="speed" id="p1" /><input type="radio" name="speed" id="p2" />
      <input type="radio" id="lone" />`);
    // An unchecked group keeps every radio, as the browser lets Tab land on the first.
    expect(ids(tabbables(document.body))).toEqual(['s2', 'p1', 'p2', 'lone']);
    expect(ids(radioGroup(byId('s1')))).toEqual(['s1', 's2']);
    expect(radioGroup(byId('lone'))).toEqual([]);
  });

  it('leaves the rest of a group reachable when its checked radio cannot take focus', () => {
    render(`
      <input type="radio" name="speed" id="page" checked inert />
      <input type="radio" name="speed" id="standard" />`);
    expect(ids(tabbables(document.body))).toEqual(['standard']);
  });

  it('positiveTabStops lists positive tabindex values, lowest first', () => {
    render(`
      <button id="zero"></button><button id="three" tabindex="3"></button>
      <button id="one" tabindex="1"></button><button id="one-b" tabindex="1"></button>`);
    const stops = tabbables(document.body);
    expect(ids(positiveTabStops(stops, document.body))).toEqual(['one', 'one-b', 'three']);
  });

  it('nextTabbable finds the first stop after a node, skipping a subtree', () => {
    render(`
      <button id="trigger"></button>
      <div id="popup"><button id="inside"></button></div>
      <button id="after"></button>`);
    expect(nextTabbable(byId('trigger'))?.id).toBe('inside');
    expect(nextTabbable(byId('trigger'), byId('popup'))?.id).toBe('after');
    expect(nextTabbable(byId('after'))).toBeUndefined();
  });

  it('isTabbable rejects a non-HTML element and accepts a button', () => {
    render('<svg id="svg"></svg><button id="b"></button>');
    expect(isTabbable(query(document, '#svg', Element))).toBe(false);
    expect(isTabbable(byId('b'))).toBe(true);
  });
});

describe('isFocusable (Zag rule, moved from the popover)', () => {
  it('counts tabindex=-1 and a press target, not a disabled or inert one', () => {
    render(`
      <div id="minus" tabindex="-1"></div><button id="off" disabled></button>
      <div inert><button id="inert"></button></div><span id="plain"></span>`);
    expect(isFocusable(byId('minus'))).toBe(true);
    expect(isFocusable(byId('off'))).toBe(false);
    expect(isFocusable(byId('inert'))).toBe(false);
    expect(isFocusable(byId('plain'))).toBe(false);
  });
});

describe('initialFocus', () => {
  it('prefers [data-autofocus] over the first tabbable', () => {
    const region = renderRegion(
      '<div id="region"><button id="first"></button><input id="auto" data-autofocus /></div>',
    );
    expect(initialFocus(region).id).toBe('auto');
  });

  it('skips [data-no-autofocus] and falls back to the content', () => {
    const region = renderRegion(
      '<div id="region"><button id="skip" data-no-autofocus></button><button id="next"></button></div>',
    );
    expect(initialFocus(region).id).toBe('next');
    const empty = renderRegion('<div id="region" tabindex="-1"><p>Text</p></div>');
    expect(initialFocus(empty)).toBe(empty);
  });
});
