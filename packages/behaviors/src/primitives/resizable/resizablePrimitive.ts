// Ported from UI SDK (vercel-labs/ui, c0159a7b), Apache-2.0; modified.
import { watchFieldsets } from '../../behaviors/fields-and-forms/form';
import { type ControllerSubscription, createController } from '../../kernel/controller';
import { definePrimitive, slotProps } from '../../kernel/definePrimitive';
import type { ChangeOptions } from '../../kernel/reasons';
import type { ChangeDetails, CommitDetails, Store } from '../../kernel/types';
import { type ResizableApi, resizableApi, type State, settings } from './resizableApi';
import { type ResizableSize, type SizeUnits, toCSS } from './resizableLayout';
import { type ResizableStorage, storageKey } from './resizableStorage';

/**
 * Why a group's layout wants to change: a handle was dragged or double-clicked, an arrow, Home or
 * End moved it, Enter collapsed or expanded a panel, the group's size moved panels sized in pixels,
 * or a controller or `api` call.
 * @stable
 */
export type ResizableLayoutChangeReason =
  | 'drag'
  | 'step-key'
  | 'collapse'
  | 'resize'
  | 'imperative';

/**
 * What `onLayoutChange` receives after the layout.
 * @stable
 */
export type ResizableLayoutChangeDetails = ChangeDetails<ResizableLayoutChangeReason>;

/**
 * What `onLayoutCommit` receives after the layout.
 * @stable
 */
export type ResizableLayoutCommitDetails = CommitDetails<ResizableLayoutChangeReason>;

/**
 * Options for every write method on a controller: `{ reason, event }`.
 * @stable
 */
export type ResizableChangeOptions = ChangeOptions<ResizableLayoutChangeReason>;

/**
 * Resizes and inspects a group from outside it: `getLayout`, `getIds`, `setLayout`, `collapse`,
 * `expand`, `resize`, `isCollapsed` and `getPixelSize`. Pass it as the Root's `controller`.
 * @stable
 */
export type ResizableController = ResizableApi & ControllerSubscription;

/**
 * Makes a controller for a resizable group. Pass it as the Root's `controller`. Its `internal`
 * is the parts' and does nothing on a controller.
 * @stable
 */
export const createResizableController = (): ResizableController =>
  createController<ResizableApi>();

/**
 * The options `resizable` takes. A component takes them as props on its root.
 * @stable
 */
export interface ResizableOptions {
  /** Each panel's size in percent, in panel order, like `[25, 75]`. Pass it to control the group. */
  layout?: number[];
  /** The layout at first, when uncontrolled. Panels' own `defaultSize` is what a server renders, so prefer that with server rendering. */
  defaultLayout?: number[];
  /** Runs while the layout changes: on every frame of a drag and every key. `details.cancel()` keeps the layout. */
  onLayoutChange?: (layout: number[], details: ResizableLayoutChangeDetails) => void;
  /** Runs once an interaction that changed the layout ends: the pointer lifts, the key comes up, or a panel collapses. For saving. */
  onLayoutCommit?: (layout: number[], details: ResizableLayoutCommitDetails) => void;
  /** The direction panels are laid out in. Horizontal panels sit side by side, vertical ones stack. Defaults to `"horizontal"`. */
  orientation?: 'horizontal' | 'vertical';
  /** Stops every handle: no drags, no keys, and handles leave the tab order. */
  disabled?: boolean;
  /** How far an arrow key moves a handle, in percent. Defaults to 1. */
  step?: number;
  /** How far Shift with an arrow key moves a handle, in percent. Defaults to 10. */
  largeStep?: number;
  /** Saves the layout when an interaction completes and restores it on the next visit, under this key. Give panels an `id` so it survives changes elsewhere on the page. */
  autoSaveId?: string;
  /** Where `autoSaveId` saves: anything with `getItem` and `setItem`, like a cookie store a server can read. Defaults to `localStorage`. */
  storage?: ResizableStorage;
  /**
   * What a double-click on a handle does: collapse or expand the panel beside it (`'collapse'`,
   * UI SDK's), put the first panel beside it with a `defaultSize` back to that size (`'reset'`,
   * react-resizable-panels' and the DS's), or nothing (`false`). Ours. Defaults to `'collapse'`.
   */
  doubleClick?: 'collapse' | 'reset' | false;
}

/**
 * The props the `panel` slot of `resizable` takes.
 * @stable
 */
export interface ResizablePanelProps {
  /** Identifies the panel for the controller, layouts and saved layouts. Generated when left out. */
  id?: string;
  /** Where the panel starts, in percent or with a unit, like `30` or `"240px"`. Without one, panels share what's left evenly. A server renders this size. */
  defaultSize?: ResizableSize;
  /** The smallest the panel gets while open. Defaults to 0. */
  minSize?: ResizableSize;
  /** The largest the panel gets. Defaults to 100. */
  maxSize?: ResizableSize;
  /** Lets the panel collapse below its minimum to `collapsedSize`: by dragging past half the way there, with Enter or a double-click on its handle, or through the controller. */
  collapsible?: boolean;
  /** The size a collapsible panel collapses to. At 0, its content leaves the tab order and the accessibility tree. Defaults to 0. */
  collapsedSize?: ResizableSize;
  /** Ours: stops the handles on either side of the panel, so only the controller resizes it. */
  disabled?: boolean;
}

/**
 * The props the `handle` slot of `resizable` takes.
 * @stable
 */
export interface ResizableHandleProps {
  /** Stops this handle: no drags and no keys, and it leaves the tab order. */
  disabled?: boolean;
}

/**
 * What a state reader of the root receives.
 * @stable
 */
export interface ResizableState {
  /** The direction panels are laid out in. */
  orientation: 'horizontal' | 'vertical';
  /** Whether the group is disabled, by its option or a disabled fieldset. */
  disabled: boolean;
  /** Disabled by a `<fieldset disabled>` around it. */
  formDisabled: boolean;
  /** Each panel's size in percent. Reading it renders on every frame of a drag. */
  layout: number[];
  /** The panels' ids, in the order `layout` lists their sizes. */
  ids: string[];
  /** The key of the handle being dragged, or `null`. */
  dragging: string | null;
  /** The key of the handle the pointer is over or within the hit area of, or `null`. */
  hovering: string | null;
}

const present = (flag: unknown) => (flag ? '' : undefined);
const isDisabled = (state: State) => state.disabled || state.formDisabled;
const orientationAttrs = (state: State) => ({ 'data-orientation': state.orientation });

// Before the group lays panels out, which is on the server, a panel takes its
// `defaultSize` as its basis and one without grows into what's left. After,
// `--resizable-panel-size` holds its share. Shares add up to 100%, so the
// handles' size comes off every panel in proportion, and a panel's share of
// what panels have is exactly its size.
function panelStyle(props: ResizablePanelProps) {
  const sized = props.defaultSize !== undefined;
  const basis = sized ? toCSS(props.defaultSize as ResizableSize) : '0px';
  return {
    flex: `${sized ? 0 : 1} 1 var(--resizable-panel-size, ${basis})`,
    minWidth: '0',
    minHeight: '0',
  };
}

/**
 * Writes what `paint` returns on `el` now and on every store change, without a render (UI SDK's
 * `live` attributes): `undefined` removes an attribute, a `--name` key sets a custom property.
 */
function paint(
  el: HTMLElement,
  store: Store<State>,
  attrs: () => Record<string, string | undefined>,
) {
  let last: Record<string, string | undefined> = {};
  const run = () => {
    const next = attrs();
    for (const [name, value] of Object.entries(next)) {
      if (last[name] === value) continue;
      if (name.startsWith('--')) {
        if (value === undefined) el.style.removeProperty(name);
        else el.style.setProperty(name, value);
      } else if (value === undefined) el.removeAttribute(name);
      else el.setAttribute(name, value);
    }
    last = next;
  };
  run();
  return store.subscribe(run);
}

// A part without an `id` gets a key of its own for the group's bookkeeping.
let generated = 0;
const keys = new WeakMap<HTMLElement, string>();
const keyOf = (el: HTMLElement) => keys.get(el) ?? '';

/**
 * Panels sharing a space, split by handles to drag or move with keys. As UI SDK's, each
 * `handle` between two `panel`s is a `role="separator"` with
 * `aria-valuenow` (the size of the panel before it, in percent) that a pointer drags (from a hit
 * area wider than the handle), arrows and Shift+arrows step, Home and End send to the panel's
 * bounds, and Enter or a double-click collapses or expands. Sizes are percent as numbers, or
 * strings in `%`, `px`, `rem`, `em`, `vh` or `vw`. Drags paint sizes as `--resizable-panel-size`
 * without a render. `autoSaveId` saves the layout. Ours: `em`/`vh`/`vw`, a panel's `disabled`,
 * `doubleClick: 'reset'`, F6 / Shift+F6 between handles, `getIds`/`getPixelSize` on the api, the
 * storage key `wds-resizable:`, and a panel's DOM id from the group's ids (`view.id`). A box sized
 * against the viewport by one edge, like a drawer or a nav panel, has no neighbour to share space
 * with: its edge is `bindSizeHandle` instead.
 * @stable
 */
export const resizable = definePrimitive({
  name: 'resizable',
  options: {
    layout: 'value',
    defaultLayout: 'value',
    onLayoutCommit: 'callback',
    orientation: 'string',
    disabled: 'boolean',
    step: 'number',
    largeStep: 'number',
    autoSaveId: 'string',
    storage: 'value',
    doubleClick: 'value',
  },
  state: (options: ResizableOptions): State => ({
    ...settings(options),
    formDisabled: false,
    layout: options.layout ?? [],
    ids: [],
    constraints: [],
    handles: {},
    hovering: null,
    dragging: null,
  }),
  sync: options => settings(options),
  controlled: ['layout'],
  commits: ['layout'],
  api: resizableApi,
  agent: {
    actions: {
      setLayout: (api, layout: number[]) => api.setLayout(layout),
      collapse: (api, panel: string) => api.collapse(panel),
      expand: (api, panel: string) => api.expand(panel),
    },
  },
  slots: {
    root: {
      attrs: state => ({
        ...orientationAttrs(state),
        'data-disabled': present(isDisabled(state)),
        'data-dragging': present(state.dragging !== null),
        style: {
          display: 'flex',
          flexDirection: state.orientation === 'vertical' ? 'column' : 'row',
        },
      }),
      bind: (el, { api, store }) => {
        const cleanups = [
          watchFieldsets(el, formDisabled => store.set({ formDisabled })),
          api.internal.bindRoot(el),
        ];
        return () => {
          for (const cleanup of cleanups) cleanup?.();
          store.set({ formDisabled: false });
        };
      },
    },

    panel: {
      props: slotProps<ResizablePanelProps>({
        id: 'string',
        defaultSize: 'value',
        minSize: 'value',
        maxSize: 'value',
        collapsible: 'boolean',
        collapsedSize: 'value',
        disabled: 'boolean',
      }),
      attrs: (state, view) => ({
        id: view.key === undefined ? undefined : view.id('panel', view.key),
        ...orientationAttrs(state),
        style: panelStyle(view.props),
      }),
      bind: (el, ctx) => {
        const key = ctx.key ?? `resizable-panel-${++generated}`;
        keys.set(el, key);
        if (!el.id) el.id = ctx.id('panel', key);
        const unbind = ctx.api.internal.bindPanel({
          el,
          key,
          get props() {
            return ctx.props as Record<string, unknown>;
          },
        });
        const stop = paint(el, ctx.store, () => {
          const value = ctx.api.internal.panelValue(key);
          if (!value) return {};
          return {
            '--resizable-panel-size': `${value.size}%`,
            'data-collapsed': present(value.collapsed),
            // Nothing shows, so nothing in it should take focus or be read.
            inert: present(value.collapsed && Math.abs(value.size) < 1e-6),
          };
        });
        return () => {
          stop();
          unbind();
        };
      },
      update: (el, ctx) => ctx.api.internal.updatePanel(el),
    },

    // It runs across the group, so a horizontal group's separator is vertical.
    // A focusable separator needs aria-valuenow, so it joins the tab order only
    // once the group lays its panels out, never in the server's HTML.
    handle: {
      role: 'separator',
      focus: 'tab-stop',
      props: slotProps<ResizableHandleProps>({ disabled: 'boolean' }),
      attrs: (state, view) => {
        const disabled = isDisabled(state) || !!view.props.disabled;
        return {
          'aria-disabled': disabled ? 'true' : undefined,
          'aria-orientation': state.orientation === 'horizontal' ? 'vertical' : 'horizontal',
          ...orientationAttrs(state),
          'data-disabled': present(disabled),
          style: { flex: 'none', touchAction: 'none', userSelect: 'none' },
        };
      },
      on: {
        keydown: (event, { api, el }) => api.internal.keydown(event, keyOf(el), el),
        keyup: (event, { api }) => api.internal.commitKeys(event),
        focusout: (_, { api }) => api.internal.commitKeys(),
        dblclick: (event, { api, el }) => api.internal.doubleClick(keyOf(el), event),
      },
      bind: (el, ctx) => {
        const key = ctx.key ?? `resizable-handle-${++generated}`;
        keys.set(el, key);
        const { api, store } = ctx;
        const unbind = api.internal.bindHandle({
          el,
          key,
          get props() {
            return ctx.props as Record<string, unknown>;
          },
        });
        const stop = paint(el, store, () => {
          const value = api.internal.handleValue(key);
          const state = store.get();
          const disabled = api.internal.handleDisabled(key);
          const focusable = !!value && !disabled;
          return {
            // As the attributes say, plus ours: a disabled panel beside it disables it too.
            'aria-disabled': disabled ? 'true' : undefined,
            'data-disabled': present(disabled),
            tabindex: focusable ? '0' : undefined,
            'aria-controls': value ? api.internal.panelElement(value.panel)?.id : undefined,
            'aria-valuenow': value ? String(Math.round(value.now)) : undefined,
            'aria-valuemin': value ? String(Math.round(value.min)) : undefined,
            'aria-valuemax': value ? String(Math.round(value.max)) : undefined,
            'data-hovering': present(state.hovering === key),
            'data-dragging': present(state.dragging === key),
          };
        });
        return () => {
          stop();
          unbind();
        };
      },
      update: (el, ctx) => ctx.api.internal.updateHandle(el),
    },
  },
});

// Re-exported locally: tsgo left `.js` off this file's first `export … from` in the built types.
export type {
  ResizableApi,
  ResizableSize,
  ResizableStorage,
  SizeUnits,
  State as ResizableInternalState,
};
export { storageKey as resizableStorageKey };
