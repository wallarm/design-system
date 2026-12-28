// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
import { afterEach, expect, it, rs } from '@rstest/core';

import { defined } from '../tests/dom';
import { accessibleName, hasAccessibleName } from './accessibleName';

afterEach(() => document.body.replaceChildren());

// The name of the element with id "target" in `markup`.
function nameIn(markup: string) {
  document.body.innerHTML = markup;
  return accessibleName(defined(document.getElementById('target')));
}

it('an input with only a title is named by it', () => {
  expect(nameIn(`<input id="target" title="Volume">`)).toBe('Volume');
});

it("an input's labels join in order", () => {
  expect(
    nameIn(`<label for="target">Start</label><label for="target">date</label><input id="target">`),
  ).toBe('Start date');
});

it('aria-labelledby text collapses its whitespace', () => {
  expect(
    nameIn(`<span id="font">Font   size</span><div id="target" aria-labelledby="font"></div>`),
  ).toBe('Font size');
});

it("an element's content leaves out what's hidden inside it", () => {
  expect(
    nameIn(`<button id="target" role="checkbox"><span hidden>Hidden only</span></button>`),
  ).toBe('');
  expect(
    nameIn(`<button id="target">
      Save
      <span aria-hidden="true">⌘S</span>
      <span style="display: none">draft</span>
      <span style="visibility: hidden">copy</span>
    </button>`),
  ).toBe('Save');
});

it('a hidden element aria-labelledby points at still names it', () => {
  expect(
    nameIn(`<span id="label" hidden>Explicit label</span>
      <button id="target" role="checkbox" aria-labelledby="label"></button>`),
  ).toBe('Explicit label');
});

it("an icon button is named by its image's alt or its icon's label or title", () => {
  expect(nameIn(`<button id="target"><img alt="Close"></button>`)).toBe('Close');
  expect(nameIn(`<button id="target"><svg role="img" aria-label="Settings"></svg></button>`)).toBe(
    'Settings',
  );
  expect(nameIn(`<button id="target"><svg><title>Search</title><path /></svg></button>`)).toBe(
    'Search',
  );
  expect(
    nameIn(`<button id="target"><svg aria-hidden="true"><title>Search</title></svg>Find</button>`),
  ).toBe('Find');
});

it("an element inside another's content adds its own label", () => {
  expect(nameIn(`<button id="target"><span aria-label="Delete"></span> row</button>`)).toBe(
    'Delete row',
  );
  expect(
    nameIn(
      `<span id="what">Archive</span><button id="target"><span aria-labelledby="what"></span></button>`,
    ),
  ).toBe('Archive');
});

it("a field inside its label doesn't repeat in its name", () => {
  expect(nameIn(`<label>Volume <input id="target" title="Level"></label>`)).toBe('Volume');
});

it('aria-labelledby inside a shadow root finds its label there', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<span id="region">Region</span><div id="list" role="listbox" aria-labelledby="region"></div>`;
  expect(accessibleName(defined(root.getElementById('list')))).toBe('Region');
});

// Chromium walks the whole page for a control's labels, so a page of named
// buttons that each read theirs mounts in quadratic time.
it('asking whether a button its text names has a name reads no labels', () => {
  document.body.innerHTML = `<button id="target">Save</button>`;
  const labels = rs.spyOn(HTMLButtonElement.prototype, 'labels', 'get');
  expect(hasAccessibleName(defined(document.getElementById('target')))).toBe(true);
  expect(labels).not.toHaveBeenCalled();
  labels.mockRestore();
});

it('a button only its label names has a name', () => {
  expect(nameIn(`<label for="target">Save</label><button id="target"></button>`)).toBe('Save');
  expect(hasAccessibleName(defined(document.getElementById('target')))).toBe(true);
});

it("children that aren't plain inline read as separate words, inline ones run together", () => {
  expect(
    nameIn(
      `<button id="target" style="display: flex"><span style="display: block">Read</span><span style="display: block">Swedish orders</span></button>`,
    ),
  ).toBe('Read Swedish orders');
  expect(
    nameIn(
      `<button id="target"><span style="display: inline-block">Read</span><span style="display: inline-block">Swedish</span></button>`,
    ),
  ).toBe('Read Swedish');
  expect(nameIn(`<button id="target"><b>Hel</b>lo</button>`)).toBe('Hello');
  expect(
    nameIn(`<button id="target">Hel<span style="display: inline-block"></span>lo</button>`),
  ).toBe('Hello');
  expect(nameIn(`<button id="target">Hel<span style="display: block"></span>lo</button>`)).toBe(
    'Hel lo',
  );
});

it('a label of plain text names without reading styles', () => {
  document.body.innerHTML = `<span id="label">Category</span><div id="target" role="listbox" aria-labelledby="label"></div>`;
  const styles = rs.spyOn(window, 'getComputedStyle');
  expect(accessibleName(defined(document.getElementById('target')))).toBe('Category');
  expect(styles).not.toHaveBeenCalled();
  styles.mockRestore();
});

it('a hidden label still gives all its text', () => {
  expect(
    nameIn(
      `<span id="label" hidden>Pick <span hidden>a</span> fruit</span><div id="target" role="listbox" aria-labelledby="label"></div>`,
    ),
  ).toBe('Pick a fruit');
});

// Ours (cc2582ec): a fieldset is named by its first legend, as browsers name it.
it('a fieldset is named by its first legend', () => {
  expect(
    nameIn(`<fieldset id="target"><legend>Billing</legend><legend>Other</legend></fieldset>`),
  ).toBe('Billing');
});

// Ours (a3bc191b): a custom element can hold its own value in `labels`.
it('an element whose labels is not the dom label list reads no labels', () => {
  document.body.innerHTML = `<div id="target" role="group" title="Mixer"></div>`;
  const el = defined(document.getElementById('target'));
  Object.defineProperty(el, 'labels', { value: { a: 'Channel A' } });
  expect(accessibleName(el)).toBe('Mixer');
});
