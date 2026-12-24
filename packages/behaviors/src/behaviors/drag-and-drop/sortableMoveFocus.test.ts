// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
// UI SDK's packages/core/test/sortable-move-focus.test.ts (4e2314f9). Ours: the outline is
// defined with our `definePrimitive`, and its row slot's `bind` runs the way an adapter does, in
// place of UI SDK's `bind(instance.part(...))`.
import { afterEach, expect, test } from '@rstest/core';

import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { SlotEventContext } from '../../kernel/types';
import { defined, query } from '../../tests/dom';
import { createTreeReorder, type TreeReorderDraft, type TreeReorderRow } from './treeReorder';

type State = { rows: TreeReorderRow[]; moving: TreeReorderDraft | null };
type RowProps = { value: string };

const outline = definePrimitive({
  name: 'outline',
  state: (options: { defaultRows: TreeReorderRow[] }): State => ({
    rows: options.defaultRows,
    moving: null,
  }),
  api: context => {
    const change = createChange(context);
    const tree = createTreeReorder<State>(context, {
      key: 'rows',
      draft: 'moving',
      set: (value, details) => change('rows', value, details),
    });
    return { tree };
  },
  slots: {
    row: {
      props: slotProps<RowProps>({ value: true }),
      bind: (el, { api, key }) => api.tree.bind(el, String(key)),
    },
  },
});

type Api = ReturnType<typeof outline.create>['api'];

const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.splice(0).forEach(cleanup => cleanup());
  document.body.replaceChildren();
});

test.each([false, true])(
  'move() from a button inside a row keeps focus there (disabled after: %s)',
  async disables => {
    const defaultRows = [
      { key: 'intro', depth: 0 },
      { key: 'welcome', depth: 1 },
      { key: 'goals', depth: 1 },
    ];
    const instance = outline.create({ defaultRows }, 'o');
    instance.connect();
    cleanups.push(() => instance.disconnect());
    const list = document.body.appendChild(document.createElement('div'));
    const els = new Map<string, HTMLElement>();
    for (const row of defaultRows) {
      const el = list.appendChild(document.createElement('div'));
      el.tabIndex = 0;
      const up = el.appendChild(document.createElement('button'));
      up.textContent = `Move ${row.key} up`;
      up.addEventListener('click', () => instance.api.tree.move(row.key, 'intro', 0));
      const context: SlotEventContext<State, Api, RowProps> = {
        id: (slot, key) => `o-${slot}-${key ?? ''}`,
        key: row.key,
        props: { value: row.key },
        api: instance.api,
        el,
        store: instance.store,
      };
      const unbind = outline.config.slots.row.bind?.(el, context);
      cleanups.push(() => unbind?.());
      els.set(row.key, el);
    }
    // A keyed framework moves the row whose place changed, which drops its focus.
    cleanups.push(
      instance.store.subscribe(() => {
        let next = list.firstElementChild;
        for (const row of instance.api.tree.rows(instance.store.get())) {
          const el = defined(els.get(row.key));
          if (el === next) {
            next = next.nextElementSibling;
          } else {
            list.insertBefore(el, next);
          }
          query(el, 'button', HTMLButtonElement).disabled =
            disables && el === list.firstElementChild;
        }
      }),
    );
    const up = query(defined(els.get('goals')), 'button', HTMLButtonElement);
    up.focus();
    up.click();
    await new Promise(resolve => setTimeout(resolve));
    expect(defined(els.get('goals')).nextElementSibling).toBe(els.get('intro'));
    expect(document.activeElement).toBe(disables ? els.get('goals') : up);
  },
);
