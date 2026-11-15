import {
  createDisclosure,
  type Disclosure,
  type DisclosureReason,
} from '../../behaviors/disclosure';
import { createRovingFocus } from '../../behaviors/rovingFocus';
import { createSelection } from '../../behaviors/selection';
import { createTreeNavigation } from '../../behaviors/treeNavigation';
import {
  type TreeCheckedState,
  type TreeCheckStrategy,
  toggleTreeChecked,
  treeCheckedStates,
} from '../../collections/treeChecked';
import { createTreeCollection, type TreeRow } from '../../collections/treeCollection';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';
import { labelOf } from '../../text/typeahead';

export type TreeViewSelectReason = 'item-press';
export type TreeViewCheckReason = 'item-press';
export type TreeViewExpandReason = DisclosureReason;

interface TreeViewCommon {
  /** Rows select on press; otherwise a branch row's press opens or closes it. */
  selectable?: boolean;
  /** Disables every item. */
  disabled?: boolean;
  /** The open branches, by item value. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (value: string[], details: ChangeDetails<TreeViewExpandReason>) => void;
  /** The checked items, as `checkStrategy` reports them (rows with a Checkbox show them). */
  checked?: string[];
  defaultChecked?: string[];
  onCheckedChange?: (value: string[], details: ChangeDetails<TreeViewCheckReason>) => void;
  /** How checks cascade and what `checked` lists. Defaults to `'leaf'`. */
  checkStrategy?: TreeCheckStrategy;
}

/** `multiple` absent: one selected item or none; `multiple`: any set, with Shift+click ranges. */
export type TreeViewOptions = TreeViewCommon &
  (
    | {
        multiple?: false;
        /** The selected item; `null` selects none. */
        value?: string | null;
        defaultValue?: string | null;
        /** Called before the change; `details.cancel()` keeps the current value. */
        onValueChange?: (
          value: string | null,
          details: ChangeDetails<TreeViewSelectReason>,
        ) => void;
      }
    | {
        multiple: true;
        value?: string[];
        defaultValue?: string[];
        onValueChange?: (value: string[], details: ChangeDetails<TreeViewSelectReason>) => void;
      }
  );

export interface TreeViewState {
  value: string | null | string[];
  expanded: string[];
  checked: string[];
  /** The row holding the tab stop; seeded from the value so the first render has one. */
  stop: string | null;
  disabled: boolean;
  selectable: boolean;
  multiple: boolean;
  strategy: TreeCheckStrategy;
  /** Items with a mounted Checkbox: they carry `aria-checked`, and Space checks them. */
  checkable: string[];
  /** Bumped when rows mount or unmount, so checked states (which read the tree's shape) recompute. */
  shape: number;
}

type ItemProps = {
  value: string;
  parent?: string | null;
  branch?: boolean;
  disabled?: boolean;
  /** `false`: a row a selectable tree can't select (a folder in a file picker). */
  selectable?: boolean;
};
type PartProps = { value: string; branch?: boolean; disabled?: boolean; selectable?: boolean };
const partProps = slotProps<PartProps>({
  value: true,
  branch: true,
  disabled: true,
  selectable: true,
});

/** A mounted row as the tree reads it. */
export interface TreeViewRowData {
  el: HTMLElement;
  parent: string | null;
  branch: boolean;
  disabled: boolean;
  selectable: boolean;
}

const present = (flag: unknown) => (flag ? '' : undefined);
const keysOf = (value: TreeViewState['value']) =>
  Array.isArray(value) ? value : value === null ? [] : [value];
const isOff = (state: TreeViewState, props: { disabled?: boolean }) =>
  state.disabled || Boolean(props.disabled);
const isOn = (state: TreeViewState, key: string) => keysOf(state.value).includes(key);
const canSelect = (state: TreeViewState, props: { disabled?: boolean; selectable?: boolean }) =>
  state.selectable && props.selectable !== false && !isOff(state, props);
const openState = (state: TreeViewState, key: string) =>
  state.expanded.includes(key) ? 'open' : 'closed';
const ariaChecked = (checked: TreeCheckedState) =>
  checked === 'indeterminate' ? 'mixed' : String(checked);
const dataChecked = (checked: TreeCheckedState) =>
  checked === 'indeterminate' ? 'indeterminate' : checked ? 'checked' : 'unchecked';
// Document order: parents before children (a branch's group is inside its treeitem).
const before = (a: HTMLElement, b: HTMLElement) =>
  a === b ? 0 : a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/**
 * Tree view (APG): nested `role="treeitem"`s in a named `role="tree"`, each branch's children in a
 * `role="group"` inside it (kept mounted, `inert` while closed). One tab stop with arrows, `*` and
 * typeahead over the rows that show; optional single or multiple selection and tri-state checks.
 */
export const treeView = definePrimitive({
  name: 'tree-view',
  state: (options: TreeViewOptions): TreeViewState => {
    const value = options.value ?? options.defaultValue ?? (options.multiple ? [] : null);
    return {
      value,
      expanded: options.expanded ?? options.defaultExpanded ?? [],
      checked: options.checked ?? options.defaultChecked ?? [],
      stop: keysOf(value)[0] ?? null,
      disabled: false,
      selectable: false,
      multiple: false,
      strategy: 'leaf',
      checkable: [],
      shape: 0,
    };
  },
  sync: options => ({
    disabled: options.disabled ?? false,
    selectable: options.selectable ?? false,
    multiple: options.multiple ?? false,
    strategy: options.checkStrategy ?? 'leaf',
  }),
  controlled: ['value', 'expanded', 'checked'],
  options: ['multiple', 'selectable', 'checkStrategy'],
  api: ctx => {
    const { store } = ctx;
    // The mounted rows, and the row parts typeahead reads labels from (so a branch's label isn't
    // its whole subtree's text).
    const rows = new Map<string, TreeViewRowData>();
    const labels = new Map<string, HTMLElement>();
    const ordered = () => [...rows].sort(([, a], [, b]) => before(a.el, b.el));
    const roving = createRovingFocus(ctx, {
      key: 'stop',
      preferred: state => keysOf(state.value)[0] ?? null,
      // APG tree: focus comes back to the selected node, not to the one focused last.
      remember: false,
      typeahead: () => true,
    });
    const expanded = createDisclosure(ctx, {
      key: 'expanded',
      multiple: () => true,
      collapsible: () => true,
    });
    // Shown when every ancestor is open. A row can register before its parent (React attaches
    // child refs first); `refresh` runs again once the parent is in.
    const shown = (key: string) => {
      for (let up = rows.get(key)?.parent ?? null; up !== null; up = rows.get(up)?.parent ?? null)
        if (!expanded.isOpen(up)) return false;
      return true;
    };
    const rovingItem = (key: string, row: TreeViewRowData) => {
      const label = labels.get(key);
      return {
        // A hidden row stays mounted (inert): keyboard and typeahead skip it like a disabled one.
        disabled: row.disabled || !shown(key),
        label: label ? labelOf(label) : undefined,
        fallback: row.parent ?? undefined,
      };
    };
    // ponytail: every row on each mount and expand, O(rows²) to mount; index rows by parent if trees get big.
    const refresh = () => {
      for (const [key, row] of rows) roving.update(key, rovingItem(key, row));
    };
    ctx.onConnect(() => store.subscribe(refresh));
    const reshape = () => store.set({ shape: store.get().shape + 1 });

    const treeRows = (): TreeRow[] =>
      ordered()
        .filter(([key]) => shown(key))
        .map(([key, row], index) => ({
          item: { value: key, label: '', children: row.branch ? [] : undefined },
          parent: row.parent,
          level: 0,
          index,
        }));
    const offKey = (key: string) => store.get().disabled || (rows.get(key)?.disabled ?? false);
    // The keyboard never opens or closes a disabled branch (`*` skips them too).
    const enabledExpanded: Disclosure = {
      ...expanded,
      open: (keys, event) =>
        expanded.open(
          (typeof keys === 'string' ? [keys] : keys).filter(key => !offKey(key)),
          event,
        ),
      close: (key, event) => !offKey(key) && expanded.close(key, event),
    };
    const nav = createTreeNavigation({ roving, rows: treeRows, expanded: enabledExpanded });
    const selection = createSelection(ctx, {
      key: 'value',
      mode: () => (ctx.options().multiple ? 'multiple' : 'single'),
      deselect: () => true,
      // Ranges run over the rows the keyboard reaches: shown and enabled.
      order: () => roving.keys(),
      disabled: key => rows.get(key)?.selectable === false,
    });
    const change = createChange(ctx);

    const collection = () =>
      createTreeCollection(
        ordered().map(([key, row]) => ({ key, parent: row.parent, branch: row.branch })),
      );
    // One pass over the tree per state, shared by every row's attrs.
    let cached: { state: TreeViewState; read: (key: string) => TreeCheckedState } | undefined;
    const checkedOf = (state: TreeViewState, key: string) => {
      const last = cached?.state;
      if (
        !cached ||
        last?.checked !== state.checked ||
        last.shape !== state.shape ||
        last.strategy !== state.strategy
      )
        cached = { state, read: treeCheckedStates(collection(), state.checked, state.strategy) };
      return cached.read(key);
    };

    return {
      roving,
      nav,
      expanded,
      selection,
      checkedOf,
      register(key: string, el: HTMLElement, data: Omit<TreeViewRowData, 'el'>) {
        const row = { el, ...data };
        rows.set(key, row);
        const off = roving.register(key, el, rovingItem(key, row));
        refresh();
        reshape();
        return () => {
          off();
          if (rows.get(key) !== row) return;
          rows.delete(key);
          reshape();
        };
      },
      update(key: string, data: Omit<TreeViewRowData, 'el'>) {
        const row = rows.get(key);
        if (!row) return;
        const moved = row.parent !== data.parent || row.branch !== data.branch;
        Object.assign(row, data);
        roving.update(key, rovingItem(key, row));
        if (moved) reshape();
      },
      label(key: string, el: HTMLElement) {
        labels.set(key, el);
        return () => {
          if (labels.get(key) === el) labels.delete(key);
        };
      },
      /**
       * A row pressed: selects it when selectable, else opens or closes a branch. In a selectable
       * tree an unselectable row does nothing (its toggle still opens it), as components/TreeView.
       */
      activate(key: string, event?: Event, modifiers?: { shift?: boolean; meta?: boolean }) {
        if (offKey(key)) return;
        const row = rows.get(key);
        if (store.get().selectable) {
          if (row?.selectable !== false) selection.press(key, event, modifiers);
        } else if (row?.branch) expanded.toggle(key, event);
      },
      toggleChecked(key: string, event?: Event) {
        if (offKey(key)) return;
        const { checked, strategy } = store.get();
        const next = toggleTreeChecked(collection(), checked, key, {
          strategy,
          checkable: other => !offKey(other),
        });
        change('checked', next, { reason: 'item-press', event });
      },
    };
  },
  slots: {
    root: {
      role: 'tree',
      attrs: state => ({
        'aria-multiselectable': (state.selectable && state.multiple) || undefined,
        'aria-disabled': state.disabled || undefined,
        'data-disabled': present(state.disabled),
      }),
    },
    item: {
      role: 'treeitem',
      focus: 'roving',
      props: slotProps<ItemProps>({
        value: true,
        parent: true,
        branch: true,
        disabled: true,
        selectable: true,
      }),
      attrs: (state, view) => {
        const key = String(view.key);
        const off = isOff(state, view.props);
        return {
          tabIndex: view.api.roving.tabIndex(state.stop, key, off),
          'aria-expanded': view.props.branch ? state.expanded.includes(key) : undefined,
          'aria-selected': canSelect(state, view.props) ? isOn(state, key) : undefined,
          'aria-checked': state.checkable.includes(key)
            ? ariaChecked(view.api.checkedOf(state, key))
            : undefined,
          // A div takes no `disabled`: the adapter turns it into `aria-disabled`.
          disabled: off || undefined,
        };
      },
      press: (ctx, event) => {
        // Clicks in the subtree bubble here; they belong to the row they started in.
        const target = event?.target as Element | undefined;
        if (target?.closest?.('[role="treeitem"]') !== ctx.el) return;
        const modifiers = event as Partial<MouseEvent> | undefined;
        ctx.api.activate(String(ctx.key), event, {
          shift: Boolean(modifiers?.shiftKey),
          meta: Boolean(modifiers?.metaKey || modifiers?.ctrlKey),
        });
      },
      on: {
        keydown: (event, ctx) => {
          // Keys bubble through the treeitems around this one; each row handles only its own.
          if (event.target !== ctx.el) return;
          const key = String(ctx.key);
          if (event.key === ' ' && ctx.store.get().checkable.includes(key)) {
            event.preventDefault();
            ctx.api.toggleChecked(key, event);
            return;
          }
          ctx.api.nav.keydown(event);
        },
      },
      bind: (el, ctx) =>
        ctx.api.register(String(ctx.key), el, {
          parent: ctx.props.parent ?? null,
          branch: Boolean(ctx.props.branch),
          disabled: isOff(ctx.store.get(), ctx.props),
          selectable: ctx.props.selectable !== false,
        }),
      update: (_el, ctx) =>
        ctx.api.update(String(ctx.key), {
          parent: ctx.props.parent ?? null,
          branch: Boolean(ctx.props.branch),
          disabled: isOff(ctx.store.get(), ctx.props),
          selectable: ctx.props.selectable !== false,
        }),
    },
    row: {
      props: partProps,
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          'data-state': view.props.branch ? openState(state, key) : undefined,
          // `"true"` when set, as components/TreeView's row renders them.
          'data-selected': (canSelect(state, view.props) && isOn(state, key)) || undefined,
          'data-disabled': isOff(state, view.props) || undefined,
        };
      },
      bind: (el, ctx) => ctx.api.label(String(ctx.key), el),
    },
    toggle: {
      props: partProps,
      attrs: (state, view) => ({
        type: 'button',
        tabIndex: -1,
        // A pointer affordance: the keyboard opens with Right/Left, and the treeitem's
        // aria-expanded tells assistive tech. A tree owns only treeitems (APG).
        'aria-hidden': true,
        disabled: isOff(state, view.props) || undefined,
      }),
      press: (ctx, event) => {
        // Handled here: the row around it must not press too.
        event?.preventDefault();
        if (isOff(ctx.store.get(), ctx.props)) return;
        const key = String(ctx.key);
        ctx.api.expanded.toggle(key, event);
        // A click focuses even a tabIndex=-1 button; the arrows work on the row, so focus goes back there.
        ctx.api.roving.focus(key);
      },
    },
    group: {
      role: 'group',
      props: partProps,
      attrs: (state, view) => {
        const closed = openState(state, String(view.key)) === 'closed';
        return { 'data-state': closed ? 'closed' : 'open', inert: closed || undefined };
      },
    },
    checkbox: {
      props: partProps,
      attrs: (state, view) => {
        const checked = view.api.checkedOf(state, String(view.key));
        return {
          'aria-hidden': true,
          'data-state': dataChecked(checked),
          'data-disabled': present(isOff(state, view.props)),
        };
      },
      press: (ctx, event) => {
        event?.preventDefault();
        ctx.api.toggleChecked(String(ctx.key), event);
      },
      bind: (_el, ctx) => {
        const key = String(ctx.key);
        const { store } = ctx;
        store.set({ checkable: [...store.get().checkable, key] });
        return () => store.set({ checkable: store.get().checkable.filter(item => item !== key) });
      },
    },
  },
});
