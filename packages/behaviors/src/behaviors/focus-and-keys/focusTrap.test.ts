// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The two radio-group cases come from `packages/core/test/focus-trap.test.ts`; the iframe cases
// from `tests/specs/dialog.spec.ts` (1db765ac).
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { ofType } from '../../tests/dom';
import { bindPersistentLayer, pushLayer } from '../popups-and-layers/layers';
import { insideActiveTrap, trapFocus } from './focusTrap';

const releases: (() => void)[] = [];
afterEach(() => {
  for (const release of releases.splice(0)) release();
  document.body.replaceChildren();
  rs.restoreAllMocks();
});

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
const byId = (id: string) => ofType(document.getElementById(id), HTMLElement, `#${id}`);
const active = () => document.activeElement?.id;

function render(markup: string) {
  document.body.innerHTML = markup;
}
function trap(...args: Parameters<typeof trapFocus>) {
  const release = trapFocus(...args);
  releases.push(release);
  return release;
}
function tab(el: Element, shiftKey = false) {
  const event = new KeyboardEvent('keydown', {
    key: 'Tab',
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
  el.dispatchEvent(event);
  return event;
}

const DIALOG = `
  <button id="page">Page</button>
  <div id="content" tabindex="-1">
    <button id="first">First</button><button id="middle">Middle</button><button id="last">Last</button>
  </div>
  <button id="after">After</button>`;

describe('trapFocus', () => {
  it('activates one frame late and moves focus to the initial focus', async () => {
    render(DIALOG);
    byId('page').focus();
    trap(() => [byId('content')]);
    expect(active()).toBe('page');
    expect(insideActiveTrap(byId('first'))).toBe(false);
    await frame();
    expect(active()).toBe('first');
    expect(insideActiveTrap(byId('first'))).toBe(true);
  });

  it('takes the initialFocus option', async () => {
    render(DIALOG);
    trap(() => [byId('content')], { initialFocus: () => byId('last') });
    await frame();
    expect(active()).toBe('last');
  });

  it('leaves focus where it is when it is already inside', async () => {
    render(DIALOG);
    byId('middle').focus();
    trap(() => [byId('content')]);
    await frame();
    expect(active()).toBe('middle');
  });

  it('onActivate gets the element focused at the frame, not at the call', async () => {
    render(DIALOG);
    byId('page').focus();
    const onActivate = rs.fn();
    trap(() => [byId('content')], { onActivate });
    byId('after').focus();
    expect(onActivate).not.toHaveBeenCalled();
    await frame();
    expect(onActivate).toHaveBeenCalledWith(byId('after'));
    expect(active()).toBe('first');
  });

  it('a release before the frame leaves no trap and prevents no Tab (StrictMode, open-then-close)', async () => {
    render(DIALOG);
    byId('page').focus();
    const onActivate = rs.fn();
    trap(() => [byId('content')], { onActivate })();
    await frame();
    await frame();
    expect(onActivate).not.toHaveBeenCalled();
    expect(active()).toBe('page');
    expect(insideActiveTrap(byId('first'))).toBe(false);
    byId('last').focus();
    expect(tab(byId('last')).defaultPrevented).toBe(false);
  });

  it('Tab from the last stop wraps to the first, Shift+Tab from the first to the last', async () => {
    render(DIALOG);
    trap(() => [byId('content')]);
    await frame();
    byId('last').focus();
    expect(tab(byId('last')).defaultPrevented).toBe(true);
    expect(active()).toBe('first');
    expect(tab(byId('first'), true).defaultPrevented).toBe(true);
    expect(active()).toBe('last');
    // Between stops Tab is native.
    byId('first').focus();
    expect(tab(byId('first')).defaultPrevented).toBe(false);
  });

  // UI SDK 8060d16d: Safari's default Tab moves only between text fields, so from the last one
  // it skips the buttons after it and lands on the body, with no focusin to pull it back.
  it("Tab keeps focus inside where the browser's Tab skips the buttons", async () => {
    render(`
      <button id="page">Page</button>
      <div id="content" tabindex="-1">
        <button id="first">First</button><input id="field" /><button id="last">Last</button>
      </div>`);
    trap(() => [byId('content')]);
    await frame();
    byId('field').focus();
    expect(tab(byId('field')).defaultPrevented).toBe(false);
    byId('field').blur();
    expect(document.activeElement).toBe(document.body);
    await new Promise(resolve => setTimeout(resolve));
    expect(active()).toBe('first');
    // Shift+Tab lands on the last stop; a native move that stays inside is left alone.
    byId('field').focus();
    tab(byId('field'), true);
    byId('field').blur();
    await new Promise(resolve => setTimeout(resolve));
    expect(active()).toBe('last');
    byId('field').focus();
    tab(byId('field'));
    byId('last').focus();
    await new Promise(resolve => setTimeout(resolve));
    expect(active()).toBe('last');
  });

  it('Shift+Tab on the content itself goes to the last stop; no stops keeps focus on it', async () => {
    render(`${DIALOG}<div id="empty" tabindex="-1"><p>Text</p></div>`);
    const release = trap(() => [byId('content')]);
    await frame();
    byId('content').focus();
    expect(tab(byId('content'), true).defaultPrevented).toBe(true);
    expect(active()).toBe('last');
    release();
    trap(() => [byId('empty')]);
    await frame();
    expect(active()).toBe('empty');
    expect(tab(byId('empty')).defaultPrevented).toBe(true);
    expect(active()).toBe('empty');
  });

  it('Tab and Shift+Tab from a focused node that is not a stop go to the stop beside it, wrapping', async () => {
    render(`
      <button id="page">Page</button>
      <div id="content" tabindex="-1">
        <h2 id="title" tabindex="-1">Title</h2><button id="first">First</button>
        <p id="note" tabindex="-1">Note</p><button id="last">Last</button><p id="end" tabindex="-1">End</p>
      </div>`);
    trap(() => [byId('content')], { initialFocus: () => byId('title') });
    await frame();
    expect(active()).toBe('title');
    expect(tab(byId('title'), true).defaultPrevented).toBe(true);
    expect(active()).toBe('last');
    byId('title').focus();
    expect(tab(byId('title')).defaultPrevented).toBe(true);
    expect(active()).toBe('first');
    byId('note').focus();
    expect(tab(byId('note'), true).defaultPrevented).toBe(true);
    expect(active()).toBe('first');
    byId('end').focus();
    expect(tab(byId('end')).defaultPrevented).toBe(true);
    expect(active()).toBe('first');
  });

  it('two containers [content, target] cycle in container order', async () => {
    render(`
      <button id="target">Target</button>
      <button id="page">Page</button>
      <div id="content" tabindex="-1"><button id="next">Next</button><button id="close">Close</button></div>`);
    trap(() => [byId('content'), byId('target')]);
    await frame();
    expect(active()).toBe('next');
    byId('close').focus();
    expect(tab(byId('close')).defaultPrevented).toBe(true);
    expect(active()).toBe('target');
    expect(tab(byId('target')).defaultPrevented).toBe(true);
    expect(active()).toBe('next');
    expect(tab(byId('next'), true).defaultPrevented).toBe(true);
    expect(active()).toBe('target');
    expect(tab(byId('target'), true).defaultPrevented).toBe(true);
    expect(active()).toBe('close');
  });

  it('steps through positive tabindex values first', async () => {
    render(`
      <div id="content" tabindex="-1">
        <button id="zero">Zero</button><button id="two" tabindex="2">Two</button><button id="one" tabindex="1">One</button>
      </div>`);
    trap(() => [byId('content')]);
    await frame();
    byId('content').focus();
    tab(byId('content'));
    expect(active()).toBe('one');
    tab(byId('one'));
    expect(active()).toBe('two');
    tab(byId('two'));
    expect(active()).toBe('zero');
    tab(byId('zero'));
    expect(active()).toBe('one');
  });

  // UI SDK focus-trap.test.ts: a modal dialog makes the page behind it inert, which jsdom
  // doesn't do itself.
  it('Tab steps onto a radio group whose checked radio is behind the trap, in every engine', async () => {
    render(`
      <input type="radio" name="speed" aria-label="Page speed" checked inert />
      <div id="content" tabindex="-1"><button id="close">Close</button>
        <input type="radio" name="speed" id="standard" /><input type="radio" name="speed" id="express" />
      </div>`);
    trap(() => [byId('content')]);
    await frame();
    byId('close').focus();
    expect(tab(byId('close')).defaultPrevented).toBe(true);
    expect(active()).toBe('standard');
  });

  it('Tab leaves a radio group the way the browser does', async () => {
    render(`
      <input type="radio" name="speed" aria-label="Page speed" checked inert />
      <div id="content" tabindex="-1"><button id="close">Close</button>
        <input type="radio" name="speed" id="standard" /><input type="radio" name="speed" id="express" />
        <input type="radio" name="size" id="small" /><input type="radio" name="size" id="large" />
        <button id="save">Save</button>
      </div>`);
    trap(() => [byId('content')]);
    await frame();
    for (const id of ['standard', 'small']) {
      byId(id).focus();
      expect(tab(byId(id)).defaultPrevented).toBe(false);
    }
  });

  it('a Tab from outside every container (a child layer) is left alone', async () => {
    render(`${DIALOG}<div id="child"><button id="option">Option</button></div>`);
    trap(() => [byId('content')], { contains: node => byId('child').contains(node) });
    await frame();
    byId('option').focus();
    expect(active()).toBe('option');
    expect(tab(byId('option')).defaultPrevented).toBe(false);
  });

  it('pulls focus that lands on the page back to the last node focused inside', async () => {
    render(DIALOG);
    trap(() => [byId('content')]);
    await frame();
    byId('middle').focus();
    byId('page').focus();
    expect(active()).toBe('middle');
  });

  it('pulls focus back to the initial focus when nothing inside was focused', async () => {
    render(DIALOG);
    byId('page').focus();
    trap(() => [byId('content')], { initialFocus: () => byId('last') });
    await frame();
    byId('last').blur();
    byId('after').focus();
    expect(active()).toBe('last');
  });

  it('keeps focus in a node the contains option accepts', async () => {
    render(`${DIALOG}<div id="child"><button id="option">Option</button></div>`);
    trap(() => [byId('content')], { contains: node => byId('child').contains(node) });
    await frame();
    byId('option').focus();
    expect(active()).toBe('option');
  });

  // Task 0 baseline: DS pulls focus out of a toast back into the modal (Alt+T, Tab, a press on
  // its Close); the lab keeps it there (a named fix, R150).
  it('keeps focus moved into a persistent layer (a toast region)', async () => {
    render(
      `${DIALOG}<section id="toasts" tabindex="-1"><button id="toast-close">Close</button></section>`,
    );
    releases.push(bindPersistentLayer(byId('toasts')));
    trap(() => [byId('content')]);
    await frame();
    byId('toasts').focus();
    expect(active()).toBe('toasts');
    byId('toast-close').focus();
    expect(active()).toBe('toast-close');
  });

  it('a newer trap pauses the older; releasing it resumes the older without a focus move', async () => {
    render(
      `${DIALOG}<div id="nested" tabindex="-1"><button id="inner">Inner</button><button id="inner-last">Inner last</button></div>`,
    );
    trap(() => [byId('content')]);
    await frame();
    const release = trap(() => [byId('nested')]);
    await frame();
    expect(active()).toBe('inner');
    // The older trap no longer pulls focus into its content.
    byId('inner-last').focus();
    expect(tab(byId('inner-last')).defaultPrevented).toBe(true);
    expect(active()).toBe('inner');
    expect(insideActiveTrap(byId('first'))).toBe(true);
    expect(insideActiveTrap(byId('inner'))).toBe(true);
    release();
    release();
    expect(active()).toBe('inner');
    expect(insideActiveTrap(byId('inner'))).toBe(false);
    // The older one is active again.
    byId('page').focus();
    expect(active()).toBe('first');
    byId('last').focus();
    expect(tab(byId('last')).defaultPrevented).toBe(true);
    expect(active()).toBe('first');
  });

  it('a trap that activates in the same frame as its logical child stays below it', async () => {
    render(
      `${DIALOG}<div id="nested" tabindex="-1"><button id="inner">Inner</button><button id="inner-last">Inner last</button></div>`,
    );
    const outerFocus = rs.fn();
    byId('first').addEventListener('focus', outerFocus);
    // React binds the child's ref first, so the child's frame runs first.
    trap(() => [byId('nested')]);
    trap(() => [byId('content')], { contains: node => byId('nested').contains(node) });
    await frame();
    expect(active()).toBe('inner');
    // Not even a passing focus, which a focus-outside dismiss of the child would see.
    expect(outerFocus).not.toHaveBeenCalled();
    byId('inner-last').focus();
    expect(tab(byId('inner-last')).defaultPrevented).toBe(true);
    expect(active()).toBe('inner');
    byId('page').focus();
    expect(active()).toBe('inner');
  });

  it('a later trap whose contains covers an open one still goes on top (Tour over a modal)', async () => {
    render(`${DIALOG}<div id="tour" tabindex="-1"><button id="tour-next">Next</button></div>`);
    trap(() => [byId('content')]);
    await frame();
    // A tour step targets the dialog content, so its contains covers it.
    trap(() => [byId('tour')], { contains: node => byId('content').contains(node) });
    await frame();
    expect(active()).toBe('tour-next');
    byId('page').focus();
    expect(active()).toBe('tour-next');
  });

  it('Tab from a shadow host that is not a stop moves natively', async () => {
    render(DIALOG);
    const host = document.createElement('div');
    host.id = 'host';
    host.attachShadow({ mode: 'open' }).innerHTML = '<button>In shadow</button>';
    byId('first').after(host);
    trap(() => [byId('content')]);
    await frame();
    rs.spyOn(document, 'activeElement', 'get').mockReturnValue(host);
    expect(tab(host).defaultPrevented).toBe(false);
  });

  // UI SDK 1db765ac and ff207805 (`tests/specs/dialog.spec.ts`), as a unit case: the iframe's own
  // Tab can't run in jsdom, so the guard the browser would land on is focused directly.
  for (const [shift, edge] of [
    [false, 'last'],
    [true, 'first'],
  ] as const) {
    it(`${shift ? 'Shift+Tab' : 'Tab'} from inside an iframe that is the ${edge} element wraps around the trap`, async () => {
      render(DIALOG);
      trap(() => [byId('content')]);
      await frame();
      const iframe = document.createElement('iframe');
      iframe.id = 'embed';
      byId('content')[shift ? 'prepend' : 'append'](iframe);
      iframe.focus();
      expect(active()).toBe('embed');
      await new Promise(resolve => setTimeout(resolve));
      const guard = ofType(
        shift ? iframe.previousElementSibling : iframe.nextElementSibling,
        HTMLElement,
      );
      expect(guard.localName).toBe('span');
      guard.focus();
      expect(active()).toBe(shift ? 'last' : 'first');
      expect(byId('content').querySelector('span')).toBeNull();
    });
  }

  it('release removes every listener', async () => {
    render(DIALOG);
    const release = trap(() => [byId('content')]);
    await frame();
    release();
    byId('last').focus();
    expect(tab(byId('last')).defaultPrevented).toBe(false);
    byId('page').focus();
    expect(active()).toBe('page');
  });
});

describe('insideActiveTrap', () => {
  it('is false in an open popover that traps nothing', async () => {
    render(`${DIALOG}<div id="popover"><button id="in-popover">In popover</button></div>`);
    const layer = pushLayer({ preset: 'popover', element: byId('popover'), onDismiss: rs.fn() });
    expect(insideActiveTrap(byId('in-popover'))).toBe(false);
    trap(() => [byId('content')]);
    await frame();
    expect(insideActiveTrap(byId('in-popover'))).toBe(false);
    expect(insideActiveTrap(byId('middle'))).toBe(true);
    expect(insideActiveTrap(null)).toBe(false);
    layer.remove();
  });
});
