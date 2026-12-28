// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// The overlay options dialog and popover share: `modal: 'trap-focus'`, the `initialFocus` /
// `finalFocus` union, `persistentElements`, `pendingAnnouncement`, an alert dialog's defaults, a
// `method="dialog"` form, popover Title / Description and `focusableWhenDisabled` triggers. The
// form and initial-focus fallback cases are upstream's (`popup-in-form.test.ts`,
// `initial-focus-fallback.test.ts`), the modality and alert cases `dialog.test.ts`'s and
// `popover.test.ts`'s, run on `mount`; the rest is ours.
import { afterEach, describe, expect, it, rs } from '@rstest/core';

import { mount } from '../../testing/mount';
import { ofType, query } from '../../tests/dom';
import { type DialogOptions, dialog } from '../dialog/dialogPrimitive';
import { type PopoverOptions, popover } from '../popover/popoverPrimitive';

const mounts: { unmount: () => void }[] = [];
const kept = <T extends { unmount: () => void }>(view: T) => {
  mounts.push(view);
  return view;
};
afterEach(() => {
  for (const view of mounts.splice(0)) view.unmount();
  rs.useRealTimers();
  document.body.replaceChildren();
});

// Dialog and popover, each mounted through its own `mount`, for the cases they share.
const overlays = [
  ['dialog', (options: DialogOptions, markup: string) => mount(dialog, options, markup)],
  ['popover', (options: PopoverOptions, markup: string) => mount(popover, options, markup)],
] as const;

const wait = (ms = 20) => new Promise(resolve => setTimeout(resolve, ms));
// A mouse press off the content's box: jsdom lays everything out at 0,0, which counts as inside.
// Down and up: a dialog's outside press counts once released (UI SDK `outsidePress: 'click'`).
const pressOff = async (el: Element) => {
  for (const type of ['pointerdown', 'pointerup']) {
    el.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        pointerType: 'mouse',
        clientX: 300,
        clientY: 300,
      }),
    );
  }
  await wait();
};
const page = () => {
  const outside = document.body.appendChild(document.createElement('button'));
  outside.textContent = 'Outside';
  return outside;
};

describe('method="dialog" forms (popup-in-form.test.ts)', () => {
  for (const [name, prevent, changes] of [
    ['closes the dialog', false, [[false, 'close-press', 'save']]],
    ['whose submit is prevented leaves the dialog open', true, []],
  ] as const) {
    it(`a method dialog form ${name}`, () => {
      const onOpenChange = rs.fn();
      const view = kept(
        mount(
          dialog,
          { defaultOpen: true, onOpenChange },
          '<positioner><content><form method="dialog"><button value="save">Save</button></form></content></positioner>',
        ),
      );
      const form = query(view.container, 'form', HTMLFormElement);
      form.addEventListener('submit', event => prevent && event.preventDefault());
      form.requestSubmit(form.querySelector('button'));
      expect(
        onOpenChange.mock.calls.map(([open, details]) => [
          open,
          details.reason,
          details.returnValue,
        ]),
      ).toEqual(changes);
    });
  }

  it('a method dialog form whose submit a handler stops still closes the dialog', () => {
    rs.useFakeTimers();
    const onOpenChange = rs.fn();
    const view = kept(
      mount(
        dialog,
        { defaultOpen: true, onOpenChange },
        '<positioner><content><form method="dialog"><button value="save">Save</button></form></content></positioner>',
      ),
    );
    const form = query(view.container, 'form', HTMLFormElement);
    form.addEventListener('submit', event => event.stopPropagation());
    form.requestSubmit(form.querySelector('button'));
    rs.runAllTimers();
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([false]);
  });

  it("a submitter's formmethod closes a popover, and other forms don't", () => {
    const onOpenChange = rs.fn();
    const view = kept(
      mount(
        popover,
        { defaultOpen: true, onOpenChange },
        '<trigger>Filter</trigger><positioner><content><form><button>Apply</button><button formmethod="dialog" value="done">Done</button></form></content></positioner>',
      ),
    );
    const form = query(view.container, 'form', HTMLFormElement);
    const [apply, done] = form.querySelectorAll('button');
    // The page handles its own submit; the dialog-method one is the popover's.
    form.addEventListener('submit', event => {
      if ('submitter' in event && event.submitter === apply) event.preventDefault();
    });
    form.requestSubmit(apply);
    expect(onOpenChange).not.toHaveBeenCalled();
    form.requestSubmit(done);
    expect(onOpenChange.mock.calls.map(([open, details]) => [open, details.returnValue])).toEqual([
      [false, 'done'],
    ]);
  });
});

describe('initialFocus (initial-focus-fallback.test.ts)', () => {
  for (const [name, mountOverlay] of overlays) {
    for (const [what, target] of [
      ['a disabled button', '<button id="save" disabled>Save</button>'],
      ["an element that can't take focus", '<p id="save">Saved</p>'],
    ]) {
      it(`${name}: an initialFocus that lands on ${what} focuses the content`, async () => {
        const view = kept(
          mountOverlay(
            { initialFocus: '#save' },
            `<trigger>Open</trigger><positioner><content>${target}<button>Cancel</button></content></positioner>`,
          ),
        );
        ofType(view.part('trigger'), HTMLElement).focus();
        await view.keys('Enter');
        await wait();
        expect(view.state.open).toBe(true);
        expect(document.activeElement).toBe(view.part('content'));
      });
    }

    it(`${name}: a selector, 'content' and 'none' pick where focus goes`, async () => {
      for (const [setting, expected] of [
        ['#two', 'two'],
        ['content', 'content'],
        ['none', 'trigger'],
      ] as const) {
        const view = mountOverlay(
          { initialFocus: setting },
          '<trigger>Open</trigger><positioner><content><button>One</button><button id="two">Two</button></content></positioner>',
        );
        ofType(view.part('trigger'), HTMLElement).focus();
        await view.keys('Enter');
        await wait();
        const want =
          expected === 'two' ? view.container.querySelector('#two') : view.part(expected);
        expect([setting, document.activeElement === want]).toEqual([setting, true]);
        view.unmount();
      }
    });

    it(`${name}: finalFocus 'none' leaves focus, a selector moves it there`, async () => {
      const outside = page();
      outside.id = 'outside';
      for (const [setting, expected] of [
        ['none', 'body'],
        ['#outside', 'outside'],
      ]) {
        const view = mountOverlay(
          { finalFocus: setting },
          '<trigger>Open</trigger><positioner><content><button>One</button></content></positioner>',
        );
        ofType(view.part('trigger'), HTMLElement).focus();
        await view.keys('Enter');
        await wait();
        await view.keys('Escape');
        await wait();
        const active = document.activeElement;
        const got =
          active === outside ? 'outside' : active === view.part('trigger') ? 'trigger' : 'body';
        expect([setting, got]).toEqual([setting, expected]);
        view.unmount();
      }
    });
  }
});

describe('dialog modality (dialog.test.ts)', () => {
  it("trap-focus and false aren't marked modal, since the page stays usable", () => {
    for (const modal of [false, 'trap-focus'] as const) {
      const view = kept(
        mount(dialog, { defaultOpen: true, modal }, '<positioner><content /></positioner>'),
      );
      expect(view.part('content')?.getAttribute('aria-modal')).not.toBe('true');
    }
  });

  it('an alert dialog is always modal', () => {
    const view = kept(
      mount(
        dialog,
        { defaultOpen: true, modal: false, role: 'alertdialog' },
        '<positioner><content /></positioner>',
      ),
    );
    expect(view.part('content')?.getAttribute('aria-modal')).toBe('true');
    expect(view.state.modal).toBe(true);
  });

  it('trap-focus wraps Tab, but leaves the page usable and closes on an outside press', async () => {
    const outside = page();
    const onOpenChange = rs.fn();
    const view = kept(
      mount(
        dialog,
        { modal: 'trap-focus', onOpenChange },
        '<trigger>Open</trigger><positioner><content><button>One</button><button>Two</button></content></positioner>',
      ),
    );
    await view.click('trigger');
    await wait();
    expect(document.activeElement?.textContent).toBe('One');
    await view.keys('Tab', 'Tab');
    expect(document.activeElement?.textContent).toBe('One');
    expect(outside.closest('[inert]')).toBe(null);
    expect(document.documentElement.style.overflow || document.body.style.overflow).toBe('');
    await pressOff(outside);
    expect(onOpenChange.mock.calls.at(-1)?.[1].reason).toBe('outside-press');
    expect(view.state.open).toBe(false);
  });
});

describe('alert dialog defaults', () => {
  const question =
    '<trigger>Delete</trigger><positioner><content><title>Delete it?</title><button>Help</button><close>Cancel</close><close value="confirm">Delete</close></content></positioner>';

  it('an outside press never closes an alert dialog, whatever closeOnOutsidePress says', async () => {
    const outside = page();
    const view = kept(mount(dialog, { role: 'alertdialog', closeOnOutsidePress: true }, question));
    await view.click('trigger');
    await wait();
    await pressOff(outside);
    expect(view.state.open).toBe(true);
    await view.keys('Escape');
    expect(view.state.open).toBe(false);
  });

  it("'auto' focus goes to the first Close part, before the first tabbable", async () => {
    const view = kept(mount(dialog, { role: 'alertdialog' }, question));
    await view.click('trigger');
    await wait();
    expect(document.activeElement?.textContent).toBe('Cancel');
  });

  it('an [autofocus] element comes before the Close part', async () => {
    const view = kept(
      mount(
        dialog,
        { role: 'alertdialog' },
        question.replace('<close value="confirm">', '<close value="confirm" data-autofocus>'),
      ),
    );
    await view.click('trigger');
    await wait();
    expect(document.activeElement?.textContent).toBe('Delete');
  });

  it('a plain dialog still focuses its first tabbable', async () => {
    const view = kept(mount(dialog, {}, question));
    await view.click('trigger');
    await wait();
    expect(document.activeElement?.textContent).toBe('Help');
  });
});

describe('persistentElements and pendingAnnouncement', () => {
  it('a persistent element stays usable over a modal dialog, and a press on it keeps it open', async () => {
    const launcher = page();
    launcher.id = 'launcher';
    const other = page();
    const view = kept(
      mount(
        dialog,
        { persistentElements: ['#launcher'] },
        '<trigger>Open</trigger><positioner><content><button>One</button></content></positioner>',
      ),
    );
    await view.click('trigger');
    await wait();
    expect(launcher.closest('[inert]')).toBe(null);
    expect(other.closest('[inert]') ?? other.getAttribute('aria-hidden')).not.toBe(null);
    await pressOff(launcher);
    expect(view.state.open).toBe(true);
    await pressOff(other);
    expect(view.state.open).toBe(false);
  });

  it("a Close part's running action announces pendingAnnouncement", async () => {
    rs.useFakeTimers();
    const view = kept(
      mount(
        dialog,
        { defaultOpen: true, pendingAnnouncement: 'Saving the rule' },
        '<positioner><content><close>Save</close></content></positioner>',
      ),
    );
    const close = ofType(view.part('close'), HTMLElement);
    // The close's action is a part prop: press through the api with one.
    view.api.pressClose(close, { action: () => new Promise(() => undefined) }, new Event('click'));
    rs.advanceTimersByTime(2000);
    expect(view.announced).toContain('Saving the rule');
  });
});

describe('popover Title and Description (popup-title.test.ts)', () => {
  it('names and describes the content from its first render, only while they render', () => {
    const named = kept(
      mount(
        popover,
        { defaultOpen: true },
        '<positioner><content><title>Notifications</title><description>Unread first</description></content></positioner>',
      ),
    );
    const content = ofType(named.part('content'), HTMLElement);
    expect(content.getAttribute('aria-labelledby')).toBe(named.part('title')?.id);
    expect(content.getAttribute('aria-describedby')).toBe(named.part('description')?.id);
    const plain = kept(
      mount(popover, { defaultOpen: true }, '<positioner><content /></positioner>'),
    );
    expect(plain.part('content')?.hasAttribute('aria-labelledby')).toBe(false);
    expect(plain.part('content')?.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('focusableWhenDisabled triggers', () => {
  for (const [name, mountOverlay] of overlays) {
    it(`${name}: a disabled trigger is native by default, aria-disabled when focusable, and never opens`, async () => {
      const native = kept(mountOverlay({}, '<trigger disabled>Open</trigger>'));
      const nativeTrigger = ofType(native.part('trigger'), HTMLButtonElement);
      expect([nativeTrigger.disabled, nativeTrigger.hasAttribute('data-disabled')]).toEqual([
        true,
        true,
      ]);
      const view = kept(
        mountOverlay({}, '<trigger disabled focusable-when-disabled>Open</trigger>'),
      );
      const trigger = ofType(view.part('trigger'), HTMLButtonElement);
      expect(trigger.disabled).toBe(false);
      expect(trigger.getAttribute('aria-disabled')).toBe('true');
      trigger.focus();
      expect(document.activeElement).toBe(trigger);
      await view.click('trigger');
      await view.keys('Enter');
      expect(view.state.open).toBe(false);
    });
  }
});
