import { createDisclosure, type DisclosureReason } from '../../behaviors/disclosure';
import { createSelection } from '../../behaviors/selection';
import {
  type TreeCheckedState,
  type TreeCheckStrategy,
  toggleTreeChecked,
  treeCheckedStates,
} from '../../collections/treeChecked';
import { createTreeCollection } from '../../collections/treeCollection';
import { createChange } from '../../kernel/createChange';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeDetails } from '../../kernel/types';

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

/** `multiple` absent: one selected item or none; `multiple`: any set, each press toggling its row. */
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
  disabled: boolean;
  selectable: boolean;
  multiple: boolean;
  strategy: TreeCheckStrategy;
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
/**
 * A row that presses (and so takes Tab, Enter, Space and Right/Left): in a selectable tree a
 * selectable one, else a branch, as components/TreeView. Other rows still take focus on a click.
 */
const isActive = (
  state: TreeViewState,
  props: { disabled?: boolean; branch?: boolean; selectable?: boolean },
) =>
  !isOff(state, props) && (state.selectable ? props.selectable !== false : Boolean(props.branch));
const dataChecked = (checked: TreeCheckedState) =>
  checked === 'indeterminate' ? 'indeterminate' : checked ? 'checked' : 'unchecked';
// Document order: parents before children (a branch's group is inside its treeitem).
const before = (a: HTMLElement, b: HTMLElement) =>
  a === b ? 0 : a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/**
 * Tree view, keyed like components/TreeView: nested `role="treeitem"`s in a named `role="tree"`, each
 * branch's children in a `role="group"` inside it (kept mounted, `inert` while closed). Every
 * pressable row is a tab stop; Enter and Space press it, Right opens and Left closes a branch, and a
 * key a row doesn't take goes on to the rows around it. Optional single or multiple selection and
 * tri-state checks.
 */
export const treeView = definePrimitive({
  name: 'tree-view',
  state: (options: TreeViewOptions): TreeViewState => {
    const value = options.value ?? options.defaultValue ?? (options.multiple ? [] : null);
    return {
      value,
      expanded: options.expanded ?? options.defaultExpanded ?? [],
      checked: options.checked ?? options.defaultChecked ?? [],
      disabled: false,
      selectable: false,
      multiple: false,
      strategy: 'leaf',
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
    // The mounted rows, for checks (the tree's shape) and presses.
    const rows = new Map<string, TreeViewRowData>();
    const ordered = () => [...rows].sort(([, a], [, b]) => before(a.el, b.el));
    const expanded = createDisclosure(ctx, {
      key: 'expanded',
      multiple: () => true,
      collapsible: () => true,
    });
    const reshape = () => store.set({ shape: store.get().shape + 1 });
    const offKey = (key: string) => store.get().disabled || (rows.get(key)?.disabled ?? false);
    const selection = createSelection(ctx, {
      key: 'value',
      mode: () => (ctx.options().multiple ? 'multiple' : 'single'),
      deselect: () => true,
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
      expanded,
      selection,
      checkedOf,
      register(key: string, el: HTMLElement, data: Omit<TreeViewRowData, 'el'>) {
        const row = { el, ...data };
        rows.set(key, row);
        reshape();
        return () => {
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
        if (moved) reshape();
      },
      /**
       * A row pressed: selects it when selectable, else opens or closes a branch. In a selectable
       * tree an unselectable row does nothing (its toggle still opens it), as components/TreeView.
       */
      activate(key: string, event?: Event) {
        if (offKey(key)) return;
        const row = rows.get(key);
        if (store.get().selectable) {
          // No Shift ranges: in components/TreeView a press toggles one row whatever the modifiers.
          if (row?.selectable !== false) selection.press(key, event);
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
      focus: 'tab-stop',
      props: slotProps<ItemProps>({
        value: true,
        parent: true,
        branch: true,
        disabled: true,
        selectable: true,
      }),
      attrs: (state, view) => {
        const key = String(view.key);
        return {
          tabIndex: isActive(state, view.props) ? 0 : -1,
          'aria-expanded': view.props.branch ? state.expanded.includes(key) : undefined,
          'aria-selected': canSelect(state, view.props) ? isOn(state, key) : undefined,
          // A div takes no `disabled`: the adapter turns it into `aria-disabled`.
          disabled: isOff(state, view.props) || undefined,
        };
      },
      on: {
        click: (event, ctx) => {
          // Clicks in the subtree bubble here; only one on this item's own row presses it.
          const row = (event.target as Element | null)?.closest?.('[data-slot$="-row"]');
          if (row?.closest('[role="treeitem"]') !== ctx.el) return;
          if (isActive(ctx.store.get(), ctx.props)) ctx.api.activate(String(ctx.key), event);
        },
        keydown: (event, ctx) => {
          // As components/TreeView: a row that doesn't take the key (a leaf, a disabled row, Right on
          // an open branch) lets it bubble to the rows around it, which take it for themselves. A
          // taken key is prevented, so the rows further out skip it. Focus stays where it is.
          const state = ctx.store.get();
          if (!isActive(state, ctx.props)) return;
          const key = String(ctx.key);
          const open = state.expanded.includes(key);
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            ctx.api.activate(key, event);
          } else if (ctx.props.branch && event.key === 'ArrowRight' && !open) {
            event.preventDefault();
            ctx.api.expanded.open(key, event);
          } else if (ctx.props.branch && event.key === 'ArrowLeft' && open) {
            event.preventDefault();
            ctx.api.expanded.close(key, event);
          }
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
    },
    toggle: {
      props: partProps,
      attrs: (state, view) => ({
        type: 'button',
        // Out of the Tab order, but a click focuses it (as components/TreeView's); keys pressed
        // there bubble to its row.
        tabIndex: -1,
        disabled: isOff(state, view.props) || undefined,
      }),
      press: (ctx, event) => {
        // Handled here: the row around it must not press too.
        event?.preventDefault();
        if (isOff(ctx.store.get(), ctx.props)) return;
        ctx.api.expanded.toggle(String(ctx.key), event);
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
      // A tab stop of its own, like the Checkbox components/TreeView rows compose.
      role: 'checkbox',
      focus: 'tab-stop',
      props: partProps,
      attrs: (state, view) => {
        const checked = view.api.checkedOf(state, String(view.key));
        const off = isOff(state, view.props);
        return {
          tabIndex: off ? -1 : 0,
          'aria-checked': ariaChecked(checked),
          'data-state': dataChecked(checked),
          // Its row carries aria-disabled; out of the Tab order like a disabled input.
          'data-disabled': present(off),
        };
      },
      on: {
        click: (event, ctx) => {
          // Handled here: the row around it must not press too.
          event.preventDefault();
          ctx.api.toggleChecked(String(ctx.key), event);
        },
        keydown: (event, ctx) => {
          // Space checks it, and stops there (components/TreeView's row takes Space from its
          // Checkbox, so a keyboard can't check a branch: not copied). Enter goes on to the row.
          if (event.key !== ' ') return;
          event.preventDefault();
          ctx.api.toggleChecked(String(ctx.key), event);
        },
      },
    },
  },
});
