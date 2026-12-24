// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// @rstest-environment node
// On a server, where nothing is ever destroyed, an instance starts nothing
// outside itself, so a module-level controller never holds a request's
// instance. From upstream's server-kept-work test. Ours: upstream's `whenKept`
// is our `onConnect`, which only `connect()` runs; the collapsible case runs
// on our accordion (R292, scaffolding).
import { describe, expect, it } from '@rstest/core';

import { createController, isControllerAttached } from '../kernel/controller';
import { definePrimitive } from '../kernel/definePrimitive';
import { accordion } from '../primitives/accordion/accordionPrimitive';
import { checkbox } from '../primitives/checkbox/checkboxPrimitive';
import { type TabsOptions, tabs } from '../primitives/tabs/tabsPrimitive';
import { checkServer } from './checkServer';

describe('checkServer in plain Node', () => {
  it('an instance made on a server attaches no controller', () => {
    expect(typeof document).toBe('undefined');
    const controller = createController<{ setValue(value: string): void }>();
    // Ours: every primitive takes a `controller`, which its options type leaves out.
    const alice: TabsOptions & { controller: typeof controller } = {
      defaultValue: 'a',
      controller,
    };
    const bob: TabsOptions & { controller: typeof controller } = { defaultValue: 'b', controller };
    tabs.create(alice, 'alice');
    tabs.create(bob, 'bob');
    expect(isControllerAttached(controller)).toBe(false);
    // Ours: an action before it attaches does nothing and returns undefined.
    expect(controller.setValue('b')).toBeUndefined();
  });

  it('an instance made on a server starts nothing onConnect waits on', () => {
    let started = 0;
    const follower = definePrimitive({
      name: 'follower',
      state: () => ({}),
      api: ctx => {
        ctx.onConnect(() => {
          started++;
        });
        return {};
      },
      slots: {},
    });
    follower.create({}, 'follower');
    expect(started).toBe(0);
  });

  it('checkServer passes tabs in plain Node', () => {
    const html = checkServer(
      tabs,
      { defaultValue: 'a' },
      '<root><list><trigger value="a">A</trigger></list><content value="a">A</content></root>',
    );
    expect(html).toContain('role="tablist"');
  });

  it('checkServer passes a checkbox in plain Node', () => {
    expect(checkServer(checkbox, {}, '<root><input aria-label="Accept"></input></root>')).toContain(
      'type="checkbox"',
    );
  });

  it('checkServer passes a collapsible in plain Node', () => {
    expect(
      checkServer(
        accordion,
        {},
        '<root><item value="a"><heading><trigger value="a">Show</trigger></heading><content value="a">More</content></item></root>',
      ),
    ).toContain('aria-expanded');
  });
});
