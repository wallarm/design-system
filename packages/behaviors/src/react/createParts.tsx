import {
  type ComponentPropsWithRef,
  type ComponentType,
  type Context,
  createContext,
  type ElementType,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
  useContext,
  useInsertionEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';

import { checkFocus, DEV, devError, devWarn } from '#dev';

import { closest } from '../kernel/closest';
import type { AnySlots, Primitive } from '../kernel/definePrimitive';
import { readState } from '../kernel/definePrimitive';
import { ignoredKey } from '../kernel/events';
import { type Ids, slotId } from '../kernel/ids';
import { checkName } from '../kernel/nameCheck';
import { isPressEvent, isRecord } from '../kernel/narrow';
import { slotAttrs, slotName } from '../kernel/slotAttrs';
import type {
  Attrs,
  ForwardableOptions,
  PropSpec,
  SlotEventContext,
  SlotInputs,
  SlotView,
  Store,
} from '../kernel/types';
import type { Part } from '../kernel/watchers';
import { mergeProps, useMergedRef } from './mergeProps';
import { Slot } from './Slot';
import { TestIdProvider, useTestId } from './testId';
import { type Box, box, type PrimitiveHandle, usePrimitive } from './usePrimitive';

type Tag = keyof React.JSX.IntrinsicElements;

/**
 * A part's element: a tag, `null` (a root with no element, which an agent finds only through its other parts), or a tag with a `data-slot` of its own.
 * @experimental
 */
export type PartSpec = Tag | null | { as: Tag; slot: string };
type TagOf<T> = T extends { as: infer A } ? A : T;

type Pascal<S extends string> = S extends `${infer Head}-${infer Tail}`
  ? `${Capitalize<Head>}${Pascal<Tail>}`
  : Capitalize<S>;

/** @experimental */
export type PartProps<E extends Tag, SlotProps = Record<never, never>> = Omit<
  ComponentPropsWithRef<E>,
  keyof SlotProps
> &
  SlotProps & {
    asChild?: boolean | undefined;
    'data-testid'?: string | undefined;
    /**
     * Keeps the part in the DOM while its slot's `present` is false, instead of unmounting it:
     * `true` hides it with `hidden`; `'inert'` keeps its box (so a field's width doesn't jump) with
     * `inert` and `aria-hidden`, for the recipe to make it invisible. Both add `data-hidden`. A
     * slot that declares a `keepMounted` prop of its own keeps that meaning.
     */
    keepMounted?: 'keepMounted' extends keyof SlotProps
      ? SlotProps['keepMounted' & keyof SlotProps]
      : boolean | 'inert' | undefined;
  };

/**
 * What a generated part takes at runtime: its `PartProps` with the element and slot types left
 * out. A part written over a generated one (`createPartSet`) takes these.
 * @internal
 */
export interface PartInput {
  children?: ReactNode;
  ref?: Ref<Element> | undefined;
  'data-testid'?: string | undefined;
  [prop: string]: unknown;
}

/** The props of a root with no element (`root: null`): only children and the test-id base. */
type BareProps<O> = O & { children?: ReactNode; 'data-testid'?: string | undefined };

/**
 * The root takes the primitive's options (and `ids`, overriding generated ids per slot, and a
 * `controller` from `createController<A>()`) as props; other parts take their slot's typed inputs
 * (`slotProps`), else an optional `value` (their key).
 * @stable
 */
export type Parts<O, E extends Record<string, PartSpec>, Slots = unknown, A = unknown> = {
  [K in keyof E & string as Pascal<K>]: ComponentType<
    K extends 'root'
      ? TagOf<E[K]> extends Tag
        ? PartProps<TagOf<E[K]>, RootOptions<O, E, A>>
        : BareProps<RootOptions<O, E, A>>
      : PartProps<TagOf<E[K]> & Tag, InputsOf<Slots, K>>
  >;
};

type RootOptions<O, E, A> = ForwardableOptions<O> & {
  ids?: Ids<keyof E & string>;
  /**
   * Drives this instance's api while it's mounted (`createController`): a controller of the api or
   * of a part of it, like the public api of a primitive whose own api has internals too.
   * @experimental
   */
  controller?: Partial<A>;
};

type InputsOf<Slots, K extends string> =
  Slots extends Record<K, infer D>
    ? unknown extends SlotInputs<D>
      ? { value?: string }
      : SlotInputs<D>
    : { value?: string };

interface PartConfig<S, A> {
  name: string;
  slot: string;
  def: AnySlots<S, A>[string];
  /** `null` for a root that renders no element of its own, like an overlay's. */
  tag: Tag | null;
  /** Replaces the `${name}-${slot}` data-slot (the test-id slot stays `slot`). */
  dataSlot?: string;
}

// A part's tag as a JSX element type.
const elementOf = (tag: Tag): ElementType => tag;

const pascal = (name: string) =>
  name.replace(/(^|-)(\w)/g, (_match, _dash, letter: string) => letter.toUpperCase());

// The DOM event types React has props for (react-dom's event plugins), as React spells them.
const REACT_NAMES =
  'abort animationEnd animationIteration animationStart auxClick beforeInput beforeToggle blur ' +
  'cancel canPlay canPlayThrough change click close compositionEnd compositionStart ' +
  'compositionUpdate contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver ' +
  'dragStart drop durationChange emptied encrypted ended error focus fullscreenChange ' +
  'fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData ' +
  'loadedMetadata loadStart lostPointerCapture mouseDown mouseEnter mouseLeave mouseMove mouseOut ' +
  'mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerEnter pointerLeave ' +
  'pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize scroll scrollEnd ' +
  'seeked seeking select stalled submit suspend timeUpdate toggle touchCancel touchEnd touchMove ' +
  'touchStart transitionCancel transitionEnd transitionRun transitionStart volumeChange waiting wheel';
// React prop names by DOM event type: `keydown` → `onKeyDown`, `focusin` → `onFocus`.
const REACT_EVENTS: Record<string, string> = {
  ...Object.fromEntries(
    REACT_NAMES.split(' ').map(name => [
      name.toLowerCase(),
      `on${name[0]?.toUpperCase()}${name.slice(1)}`,
    ]),
  ),
  dblclick: 'onDoubleClick',
  focusin: 'onFocus',
  focusout: 'onBlur',
};
// `focus`/`blur` don't bubble in the DOM; React's onFocus/onBlur do (they are focusin/focusout).
const OWN_TARGET = new Set(['focus', 'blur']);

// Elements that turn Enter/Space into a click themselves; others get `press` from the keyboard.
const NATIVE = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY']);
// An `a[href]` activates on Enter itself. A link (no role or `role="link"`) gets no keyboard press
// at all; one with another role (`<a href role="button">`) still presses on Space.
const activatesOn = (el: HTMLElement, key: string) =>
  NATIVE.has(el.tagName) ||
  (el.tagName === 'A' &&
    el.hasAttribute('href') &&
    (key === 'Enter' || (el.getAttribute('role') ?? 'link') === 'link'));
// Elements whose Space keydown the adapter took (not prevented first by the consumer): only those
// press on keyup, as a native button skips its click when Space keydown was prevented.
const spaceArmed = new WeakSet<HTMLElement>();

// Elements with a `disabled` attribute; on others the adapter sets `aria-disabled` instead.
const DISABLEABLE = new Set([
  'button',
  'input',
  'select',
  'textarea',
  'fieldset',
  'optgroup',
  'option',
]);

// What `getSnapshot` returns for a part that is not present.
const HIDDEN = '';
// What a kept part that isn't present adds to its attributes, by `keepMounted` mode.
const KEPT_HIDDEN: Record<'true' | 'inert', Attrs> = {
  true: { hidden: true, 'data-hidden': '' },
  inert: { inert: true, 'aria-hidden': 'true', 'data-hidden': '' },
};

function shallowEqual(a: Readonly<Record<string, unknown>>, b: Readonly<Record<string, unknown>>) {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => Object.is(a[key], b[key]));
}

/**
 * Keeps a part's last snapshot while all it was made from is the same (`SlotDefinition.reads`).
 * Only a memo, so a render React throws away may write it too.
 */
function lastSnapshot() {
  let from: unknown[] = [];
  let snapshot = HIDDEN;
  return (next: unknown[], read: () => string) => {
    if (
      from.length !== next.length ||
      from.some((value, index) => !Object.is(value, next[index]))
    ) {
      snapshot = read();
      from = next;
    }
    return snapshot;
  };
}

/** Option props of the root: each state key, its `default<Key>` and its `on<Key>Change`. */
function isOption(prop: string, state: object) {
  const key = prop.replace(
    /^default(\w)|^on(\w)(.*)Change$/,
    (_match, first: string, onFirst: string, rest: string) =>
      first ? first.toLowerCase() : `${onFirst.toLowerCase()}${rest}`,
  );
  return key in state;
}

/**
 * A slot event context whose `props` is a getter, so a ctx kept by `bind` sees each committed
 * render's props. Outside the component: React Compiler bails out on object getters.
 */
function eventContext<S, A>(
  id: SlotView<A>['id'],
  key: string | undefined,
  api: A,
  latest: Box<Record<string, unknown>>,
  el: HTMLElement,
  store: Store<S>,
): SlotEventContext<S, A> {
  return {
    id,
    key,
    get props() {
      return latest.get();
    },
    api,
    el,
    store,
  };
}

/** A part's entry in `instance.parts`; `props` reads the latest committed props. Outside the
 * component, as `eventContext`: React Compiler bails out on object getters. */
function partRecord(
  slot: string,
  key: string,
  latest: Box<Record<string, unknown>>,
  el: HTMLElement,
): Part {
  return {
    slot,
    key,
    get props() {
      return latest.get();
    },
    el,
  };
}

/**
 * Renders one slot of `handle`: kernel attrs and handlers merged with `props`, re-rendering only
 * when its attrs change. `options` are this render's (the root's props, passed down to parts
 * through context), so a part never renders the previous render's options.
 */
function useSlot<O, S, A>(
  handle: PrimitiveHandle<O, S, A>,
  part: PartConfig<S, A>,
  props: Record<string, unknown>,
  domProps: PartInput,
  testId: string | undefined,
  options: O,
  root: boolean,
): ReactElement | null {
  const { primitive, instance, api } = handle;
  const { def, slot } = part;
  const { asChild, children, keepMounted: given, ...attrProps } = domProps;
  // A slot that declares a `keepMounted` prop of its own decides presence with it in `present`.
  const keepMounted = def.props?.includes('keepMounted') ? undefined : given;
  // Part inputs (`value`, `disabled`, …) stay in `view.props` but never reach the DOM.
  const rest = def.props
    ? Object.fromEntries(Object.entries(attrProps).filter(([prop]) => !def.props?.includes(prop)))
    : attrProps;
  // The root's props are options: its `value` is state, not a key.
  const ownKey = root ? undefined : (props.value ?? props.id);
  // oxlint-disable-next-line typescript/no-base-to-string -- a part's value or id is a string (R333); String() keeps any other key as it was
  const key = ownKey === undefined ? undefined : String(ownKey);
  // Render reads this render's options; handlers read the committed ones (and stay stable).
  const id = (target: string, targetKey?: string) =>
    slotId(instance.id, options, target, targetKey);
  const committedId = (target: string, targetKey?: string) =>
    slotId(instance.id, handle.options(), target, targetKey);
  const view: SlotView<A> = { id, key, props, api };

  // Handlers and `bind` read the latest committed props, so they don't depend on `props` and the
  // ref callback stays the same while id/key do (a new ref callback makes React re-run `bind`).
  const [latest] = useState(() => box(props));
  // The bound element, and whether `bind` ran for it in this commit (then `update` runs only when
  // the root got new options too).
  const [bound] = useState(() => box<{ el: HTMLElement; fresh: boolean } | null>(null));
  const { store } = instance;
  const context = (el: HTMLElement, at = key) =>
    eventContext<S, A>(committedId, at, api, latest, el, store);
  // oxlint-disable-next-line typescript/unbound-method -- slot hooks are declared as methods for bivariant params; none reads `this`
  const { press, bind, update } = def;
  // Before refs attach, so a `bind` that runs in this commit (a new ref callback) sees these props.
  useInsertionEffect(() => latest.set(props));
  useLayoutEffect(() => {
    const current = bound.get();
    if (!current) return;
    const { fresh } = current;
    current.fresh = false;
    if (DEV && fresh) {
      const { focus } = def;
      const how =
        typeof focus === 'function'
          ? focus(readState(primitive, store.get(), options), view)
          : focus;
      checkFocus(how, slot, current.el, part.name);
    }
    if (update) handle.afterOptions(() => update(current.el, context(current.el)), fresh);
  });

  // A string snapshot: equal attrs compare equal, so unrelated store changes skip this part.
  const [keep] = useState(lastSnapshot);
  const getSnapshot = () => {
    const state = readState(primitive, store.get(), options);
    const read = () => {
      const absent = def.present?.(state, view) === false;
      if (absent && !keepMounted) return HIDDEN;
      const attrs = slotAttrs(part.name, slot, def, state, view, rest, part.dataSlot);
      return JSON.stringify(
        absent ? { ...attrs, ...KEPT_HIDDEN[keepMounted === 'inert' ? 'inert' : 'true'] } : attrs,
      );
    };
    const reads = def.reads?.(state, view);
    return reads === undefined
      ? read()
      : keep([reads, key, props, rest, options, keepMounted], read);
  };
  const snapshot = useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
  // A watched value: a change re-renders the part, so `update` runs after its commit.
  const getTracked = () => def.track?.(readState(primitive, store.get(), options));
  useSyncExternalStore(store.subscribe, getTracked, getTracked);
  // Records the part in `instance.parts` and runs `bind` for the element. One callback per key
  // (not per render, with or without React Compiler): a new one makes the merged ref swap it,
  // re-running `bind` with the new key and moving the part's entry (R252).
  const bindFor = (at: string | undefined) => (el: HTMLElement | null) => {
    if (!el) return;
    const { parts } = instance;
    const current = latest.get();
    // The root's `value` is an option, not a key (as `ownKey`), so the agent finds it keyless.
    const partKey = !root && typeof current.value === 'string' ? current.value : '';
    const mapKey = `${slot}:${partKey}`;
    // Upstream `bind`: an entry another connected element of the same key holds stays its.
    if (!parts.get(mapKey)?.el.isConnected) {
      parts.set(mapKey, partRecord(slot, partKey, latest, el));
    }
    bound.set({ el, fresh: true });
    const cleanup = bind?.(el, context(el, at));
    return () => {
      // Only its own entry, as upstream `owner.parts.get(mapKey) === part`.
      if (parts.get(mapKey)?.el === el) parts.delete(mapKey);
      bound.set(null);
      cleanup?.();
    };
  };
  const [binding, setBinding] = useState(() => ({ key, ref: bindFor(key) }));
  if (binding.key !== key) setBinding({ key, ref: bindFor(key) });
  // The rendered tag: the part's, or an `asChild` host element's. A component child's is unknown
  // until it binds; then its element's tag is recorded (one re-render, in the same commit).
  const [boundTag, setBoundTag] = useState<string>();
  const [recordTag] = useState(() => (el: HTMLElement | null) => {
    if (el) setBoundTag(el.tagName.toLowerCase());
  });
  const ownTag = asChild
    ? isValidElement(children) && typeof children.type === 'string'
      ? children.type
      : undefined
    : (part.tag ?? undefined);
  const host = asChild && ownTag === undefined ? boundTag : ownTag;
  // DEV: warns when the bound element is a control nobody can name (always called, same hook order).
  const [nameRef] = useState(() =>
    DEV
      ? (el: HTMLElement | null) => {
          if (el) checkName(el, `${part.name}.${slot}`);
        }
      : undefined,
  );
  const ref = useMergedRef(
    binding.ref,
    useMergedRef(
      nameRef,
      useMergedRef(asChild && ownTag === undefined ? recordTag : undefined, attrProps.ref),
    ),
  );

  if (snapshot === HIDDEN) return null;
  if (part.tag === null) return <>{children}</>;

  const attrs: unknown = JSON.parse(snapshot);
  const builtIn: Record<string, unknown> = {
    ...(isRecord(attrs) ? attrs : {}),
    'data-testid': testId,
  };
  if (builtIn.disabled) {
    // An unbound component child may render a form control, so it gets both (`disabled` keeps a
    // rendered <button> inert, `aria-disabled` covers a non-form host) until its tag is known.
    if (host === undefined || !DISABLEABLE.has(host)) builtIn['aria-disabled'] = 'true';
    if (host !== undefined && !DISABLEABLE.has(host)) delete builtIn.disabled;
  }
  if (def.typeOnButtonHost && host !== undefined && host !== 'button') delete builtIn.type;
  const childType =
    asChild && isValidElement<{ type?: unknown }>(children) ? children.props.type : undefined;
  if (def.typeYieldsToUser && (attrProps.type ?? childType) !== undefined) delete builtIn.type;
  // Built-in handlers per React prop, run in order until one prevents the event.
  const handlers: Record<string, ((event: SyntheticEvent<HTMLElement>) => void)[]> = {};
  const add = (prop: string, run: (event: SyntheticEvent<HTMLElement>) => void) => {
    handlers[prop] = [...(handlers[prop] ?? []), run];
  };
  for (const [type, on] of Object.entries(def.on ?? {})) {
    if (!on) continue;
    // Method syntax, as `SlotBehavior.on` declares it: a slot's `keydown` handler takes the
    // KeyboardEvent React's `onKeyDown` brings.
    const handler: { run(event: Event, ctx: SlotEventContext<S, A>): void }['run'] = on;
    const prop = REACT_EVENTS[type];
    if (!prop) continue;
    add(prop, event => {
      if (OWN_TARGET.has(type) && event.target !== event.currentTarget) return;
      // An IME's composing key or autofill's keyless keydown reaches no slot handler (upstream).
      if (ignoredKey(event.nativeEvent)) return;
      handler(event.nativeEvent, context(event.currentTarget));
      // A slot handler stops the native event; React's own bubbling has to stop with it.
      // oxlint-disable-next-line typescript/no-deprecated -- the one read that tells a native event's stopPropagation() was called
      if (event.nativeEvent.cancelBubble) event.stopPropagation();
    });
  }
  if (press) {
    const run = (event: SyntheticEvent<HTMLElement>) => {
      const native = event.nativeEvent;
      press(context(event.currentTarget), isPressEvent(native) ? native : undefined);
      // A press that prevents the native event prevents React's too: a router's link checks it.
      if (event.nativeEvent.defaultPrevented) event.preventDefault();
    };
    add('onClick', run);
    // Keyboard press for elements that don't click on Enter/Space: Enter on keydown, Space on
    // keyup (its keydown is prevented so the page doesn't scroll, as for a native button).
    const own = (event: SyntheticEvent<HTMLElement>, key: string) =>
      !ignoredKey(event.nativeEvent) &&
      'key' in event.nativeEvent &&
      event.nativeEvent.key === key &&
      event.target === event.currentTarget &&
      !activatesOn(event.currentTarget, key);
    add('onKeyDown', event => {
      if (own(event, ' ')) {
        event.preventDefault();
        spaceArmed.add(event.currentTarget);
      } else if (own(event, 'Enter')) run(event);
    });
    add('onKeyUp', event => {
      if (own(event, ' ') && spaceArmed.delete(event.currentTarget)) run(event);
    });
  }
  for (const [prop, list] of Object.entries(handlers)) {
    builtIn[prop] = (event: SyntheticEvent<HTMLElement>) => {
      // A slot handler prevents the native event; the consumer may prevent either.
      for (const run of list) {
        if (!event.defaultPrevented && !event.nativeEvent.defaultPrevented) run(event);
      }
    };
  }
  if (DEV && !root && rest.id !== undefined && 'id' in builtIn) {
    throw devError(
      'WDS-B022',
      `[behaviors] ${pascal(part.name)}${pascal(slot)}: a consumer \`id\` breaks the ids other parts ` +
        'reference; set it through Root `ids` instead.',
    );
  }
  const merged = mergeProps(builtIn, rest);
  if (press) {
    // Like a native button, losing focus cancels a pending Space press. Wraps the merged handler:
    // blur can't be canceled, so neither a slot's nor the consumer's preventDefault may skip it.
    const blur = merged.onBlur;
    merged.onBlur = (event: SyntheticEvent<HTMLElement>) => {
      if (event.target === event.currentTarget) spaceArmed.delete(event.currentTarget);
      if (typeof blur === 'function') blur(event);
    };
  }
  if (asChild) {
    return (
      <Slot {...merged} ref={ref}>
        {children}
      </Slot>
    );
  }
  const Element = elementOf(part.tag);
  return (
    // oxlint-disable-next-line react/static-components -- `elementOf` returns the part's tag string, the same every render; no component is created
    <Element {...merged} ref={ref}>
      {children}
    </Element>
  );
}

/**
 * What `createParts` returns besides the parts: a hook into the nearest `Root`.
 * @stable
 */
export interface PartsRoot<S, A> {
  /**
   * `select(state, api)` of the nearest `Root` above (state is this render's options over the
   * store), re-rendering when the store changes; `undefined` outside one. For what a styled part
   * draws from state (an icon) and for composing primitives (a group feeding its items). `id` is
   * `view.id` of this render's options: an id the api builds reads the committed ones, a render behind.
   */
  useRoot: <T>(select: (state: S, api: A, id: SlotView<A>['id']) => T) => T | undefined;
}

/**
 * The slots some part's prop spec names in `from` (`'item'`, `'group.id'` → `group`): only their
 * parts provide their props to the parts inside. Internal: exported for tests.
 */
export function partScopeSlots<O, S, A>(primitive: Primitive<O, S, A, AnySlots<S, A>>): string[] {
  const slots = Object.values(primitive.config.slots);
  const named = slots.flatMap(def =>
    Object.values(def.props?.specs ?? {}).flatMap(spec =>
      typeof spec === 'object' ? [spec.from.split('.')[0] ?? ''] : [],
    ),
  );
  return [...new Set(named)];
}

/** The props of the enclosing parts of the scope slots, by slot. */
type Scope = Readonly<Record<string, Record<string, unknown>>>;

/**
 * `props` with each prop left out taken from the enclosing part its spec names: `from: 'item'`
 * reads the item's prop of the same name, `from: 'group.id'` the group's `id`. In development, a
 * part outside the slot of a `required` spec throws.
 */
function inherit(
  props: Record<string, unknown>,
  specs: Readonly<Record<string, PropSpec>> | undefined,
  scope: Scope,
  name: string,
  part: string,
) {
  let resolved = props;
  for (const [prop, spec] of Object.entries(specs ?? {})) {
    if (typeof spec !== 'object') continue;
    const [slot = '', from = prop] = spec.from.split('.');
    const enclosing = scope[slot];
    if (!enclosing) {
      if (DEV && spec.required) {
        throw devError('WDS-B024', `[behaviors] ${part} must be inside <${name}${pascal(slot)}>.`);
      }
      continue;
    }
    if (resolved[prop] === undefined && enclosing[from] !== undefined) {
      resolved = { ...resolved, [prop]: enclosing[from] };
    }
  }
  return resolved;
}

const NO_SCOPE: Scope = {};

/** A Root's instance and the options of its render, as parts read them. */
interface Owner<O, S, A> {
  handle: PrimitiveHandle<O, S, A>;
  options: O;
}

// One context set serves every Root of a primitive, whichever part set or `usePart` made it, so
// what they hold is an owner of some primitive: `ownerOf` gives it back its types.
interface AnyOwner {
  handle: { primitive: object };
  options: unknown;
}

/**
 * Whether `owner` belongs to `primitive`: every owner of one primitive has its option, state and
 * api types, since a primitive's handles all come from it.
 */
function ownerOf<O, S, A>(
  owner: AnyOwner | undefined,
  primitive: Primitive<O, S, A, unknown>,
): owner is Owner<O, S, A> & AnyOwner {
  return owner?.handle.primitive === primitive;
}

/** The contexts every Root of one primitive provides, whichever part set it comes from (R301). */
interface PrimitiveScope {
  Owner: Context<AnyOwner | undefined>;
  Scope: Context<Scope>;
  /** How many Roots of the primitive, generated or `usePart`, are above. */
  Depth: Context<number>;
  /** The nearest `usePart` root given a handle, and its depth. */
  Hand: Context<HandRoot | undefined>;
}

interface HandRoot extends AnyOwner {
  depth: number;
}

const scopes = new WeakMap<object, PrimitiveScope>();

/** A generated part: its slot, component name, `data-slot` and the component itself. @internal */
export interface PartInfo {
  slot: string;
  displayName: string;
  dataSlot: string;
  /** The part set's name, `createParts`' third argument. */
  set: string;
  /** The generated component: the docs look up the name `/react` exports it under. */
  component?: unknown;
}

/**
 * Every part `createParts` made for a primitive, by primitive (all its part sets), for the docs
 * generator's part reference. Written once per `createParts` call, at module load. @internal
 */
export const PARTS_INFO = new WeakMap<object, PartInfo[]>();

/** `primitive`'s contexts, made on first use. Internal: read by `usePart`/`useNearest`. */
function scopeOf(primitive: object): PrimitiveScope {
  let scope = scopes.get(primitive);
  if (!scope) {
    scope = {
      Owner: createContext<AnyOwner | undefined>(undefined),
      Scope: createContext<Scope>(NO_SCOPE),
      Depth: createContext(0),
      Hand: createContext<HandRoot | undefined>(undefined),
    };
    scopes.set(primitive, scope);
  }
  return scope;
}

/**
 * The nearest instance of `primitive` above (its Root's, from any part set or `usePart`), or
 * `undefined` outside one: a hand-written part reads and calls its api.
 * @experimental
 */
export function useNearest<O, S, A>(
  primitive: Primitive<O, S, A, unknown>,
): PrimitiveHandle<O, S, A> | undefined {
  const owner = useContext(scopeOf(primitive).Owner);
  return ownerOf(owner, primitive) ? owner.handle : undefined;
}

/**
 * Renders one part written by hand: `slot`'s attributes and handlers merged into `props`, as the
 * generated part of that slot renders them. `target` is the primitive (its nearest instance, else
 * `WDS-B026`) or a `usePrimitive` handle, whose instance the parts inside then find. `slotProps`
 * are the slot's inputs (`value`, `disabled`); left-out inherited ones come from the enclosing part.
 * `dataSlot` replaces the part's `data-slot`, as a `createParts` spec's `{ as, slot }` does.
 * `options` are the ones given to `usePrimitive` in this render, for a handle: the handle alone has
 * only the committed ones, one render behind, so a controlled value would read back stale.
 * @experimental
 */
export function usePart<O, S, A, T extends Tag = 'div'>(
  target: Primitive<O, S, A, AnySlots<S, A>> | PrimitiveHandle<O, S, A>,
  slot: string,
  slotProps: Record<string, unknown> = {},
  props?: PartProps<T> & PartInput,
  tag?: T,
  dataSlot?: string,
  options?: O,
): ReactElement | null {
  // `handle.options()` reads a box the handle's `usePrimitive` updates in a layout effect; the
  // handle never changes, so the compiler would cache the first render's options for good.
  'use no memo';
  const given = 'instance' in target ? target : undefined;
  const primitive = 'instance' in target ? target.primitive : target;
  const context = scopeOf(primitive);
  const around = useContext(context.Owner);
  const nearest = ownerOf(around, primitive) ? around : undefined;
  const aroundScope = useContext(context.Scope);
  const depth = useContext(context.Depth) + 1;
  const own: PartInput = props ?? {};
  const derivedTestId = useTestId(slot, own['data-testid']);
  const name = pascal(primitive.name);
  const handle = given ?? nearest?.handle;
  if (!handle) {
    throw devError('WDS-B026', `[behaviors] ${name}${pascal(slot)} must be inside <${name}Root>`);
  }
  const def = primitive.config.slots[slot];
  if (!def) {
    const near = DEV && closest(slot, Object.keys(primitive.config.slots));
    const hint = near ? ` Did you mean "${near}"?` : '';
    throw devError('WDS-B020', `[behaviors] ${primitive.name} has no slot "${slot}".${hint}`);
  }
  const root = slot === 'root';
  // A handle given directly starts a new instance's scope; the nearest one continues its own.
  const fresh = !nearest || handle !== nearest.handle;
  const scope = fresh ? NO_SCOPE : aroundScope;
  const rendered = !fresh && nearest ? nearest.options : (options ?? handle.options());
  const testId = root ? own['data-testid'] : derivedTestId;
  const inherited = inherit(slotProps, def.props?.specs, scope, name, `${name}${pascal(slot)}`);
  if (DEV && typeof own.role === 'string' && def.role !== undefined && own.role !== def.role) {
    warnRole(`${name}${pascal(slot)}`, own.role, def.role);
  }
  const part: PartConfig<S, A> = { name: primitive.name, slot, def, tag: tag ?? 'div', dataSlot };
  const element = useSlot(handle, part, inherited, own, testId, rendered, root);
  const provides = partScopeSlots(primitive).includes(slot);
  if (!fresh && !provides) return element;
  const inner = provides ? { ...scope, [slot]: inherited } : scope;
  const scoped = <context.Scope value={inner}>{element}</context.Scope>;
  if (!fresh) return scoped;
  // The generated parts inside take this instance over their own set's Root further up.
  const hand: HandRoot & Owner<O, S, A> = { handle, options: rendered, depth };
  return (
    <context.Owner value={hand}>
      <context.Depth value={depth}>
        <context.Hand value={hand}>
          {root ? <TestIdProvider value={testId}>{scoped}</TestIdProvider> : scoped}
        </context.Hand>
      </context.Depth>
    </context.Owner>
  );
}

// Each `part:role` warned about, so a re-rendering part warns once.
const roleWarned = new Set<string>();
function warnRole(part: string, role: string, slotRole: string) {
  const key = `${part}:${role}`;
  if (roleWarned.has(key)) return;
  roleWarned.add(key);
  devWarn(
    'WDS-B028',
    `[behaviors] ${part}: \`role="${role}"\` replaces the slot's \`role="${slotRole}"\`, so its ` +
      'keyboard and ARIA no longer match what it says it is.',
  );
}

// What `useRoot` subscribes to outside a Root.
const NO_SUBSCRIBE = () => () => undefined;

/** A generated part component, as it runs: a part set's wrapper renders these. @internal */
export type RawPart = (props: PartInput) => ReactElement | null;

/**
 * The components of a part set as they run, for a part set that wraps some of them (`createPartSet`):
 * `root` takes the options, `parts` the other slots' parts by component name (`Item`).
 * @internal
 */
export interface RawParts<O> {
  root: ((props: O & PartInput) => ReactElement | null) | undefined;
  parts: Readonly<Record<string, RawPart>>;
}

/** `raw.parts[name]`, or a thrown error for a part set without it. @internal */
export function rawPart(raw: Pick<RawParts<unknown>, 'parts'>, name: string): RawPart {
  const part = raw.parts[name];
  if (!part) throw new Error(`No ${name} part`);
  return part;
}

// Whether `parts` has a component for each slot of `elements`, named as `Parts` names them.
function isParts<O, E extends Record<string, PartSpec>, Slots, A>(
  parts: Record<string, unknown>,
  elements: E,
): parts is Parts<O, E, Slots, A> {
  return Object.keys(elements).every(slot => typeof parts[pascal(slot)] === 'function');
}

/**
 * React components for each slot of `primitive`, rendered as the given elements. `Root` owns the
 * instance (its props are the options) and the `data-testid` base; the other parts read both from it.
 * @stable
 */
/*! @__NO_SIDE_EFFECTS__ */ export function createParts<
  O,
  S,
  A,
  Slots extends AnySlots<S, A>,
  E extends { [K in keyof Slots]: PartSpec } & Record<string, PartSpec>,
>(primitive: Primitive<O, S, A, Slots>, elements: E): Parts<O, E, Slots, A> & PartsRoot<S, A> {
  return createPartSet(primitive, elements).parts;
}

/**
 * `createParts`, with the components as they run (`raw`) for a part set that wraps some of them,
 * like one that gives each item a key of its own. @internal
 */
/*! @__NO_SIDE_EFFECTS__ */ export function createPartSet<
  O,
  S,
  A,
  Slots extends AnySlots<S, A>,
  E extends { [K in keyof Slots]: PartSpec } & Record<string, PartSpec>,
>(
  primitive: Primitive<O, S, A, Slots>,
  elements: E,
): { parts: Parts<O, E, Slots, A> & PartsRoot<S, A>; raw: RawParts<O> } {
  const slots: AnySlots<S, A> = primitive.config.slots;
  const OwnerContext = createContext<Owner<O, S, A> | undefined>(undefined);
  // The depth of this set's nearest Root, against a closer `usePart` root's (shared.Hand).
  const DepthContext = createContext(0);
  const name = pascal(primitive.name);
  const optionKeys = primitive.options;
  // Each scope slot's part provides its props, merged with the enclosing ones (R250).
  const scopeSlots = partScopeSlots(primitive);
  // Shared with every part set of this primitive and `usePart`: a hand-written item's scope
  // reaches the generated parts inside it.
  const shared = scopeOf(primitive);
  const ScopeContext = shared.Scope;
  const parts: Record<string, RawPart> = {};
  let root: RawParts<O>['root'];
  // This part set's Root, else the nearest Root of the primitive (another set's, or a `usePart`
  // root): a part set's own Root wins, so two sets of one primitive stay apart, unless a `usePart`
  // root sits closer, whose instance its inner parts then find.
  function useOwner(): Owner<O, S, A> | undefined {
    const own = useContext(OwnerContext);
    const ownDepth = useContext(DepthContext);
    const hand = useContext(shared.Hand);
    const nearest = useContext(shared.Owner);
    // This set's Root, unless a `usePart` root sits between it and the part.
    if (own && hand && hand.depth > ownDepth && ownerOf(hand, primitive)) return hand;
    if (own) return own;
    return ownerOf(nearest, primitive) ? nearest : undefined;
  }

  for (const [slot, spec] of Object.entries(elements)) {
    const def = slots[slot];
    if (!def) {
      const near = DEV && closest(slot, Object.keys(slots));
      const hint = near ? ` Did you mean "${near}"?` : '';
      throw devError('WDS-B020', `[behaviors] ${primitive.name} has no slot "${slot}".${hint}`);
    }
    if (DEV) {
      for (const type in def.on) {
        if (!REACT_EVENTS[type]) {
          throw devError(
            'WDS-B021',
            `[behaviors] ${primitive.name}-${slot}: unknown event "${type}".`,
          );
        }
      }
    }
    const part: PartConfig<S, A> =
      spec !== null && typeof spec === 'object'
        ? { name: primitive.name, slot, def, tag: spec.as, dataSlot: spec.slot }
        : { name: primitive.name, slot, def, tag: spec };
    const displayName = `${name}${pascal(slot)}`;

    const Root = (props: O & PartInput) => {
      const handle = usePrimitive(primitive, props);
      const depth = useContext(shared.Depth) + 1;
      const state = handle.instance.store.get();
      const isOptionProp = (prop: string) =>
        (isRecord(state) && isOption(prop, state)) || optionKeys.includes(prop);
      const entries = Object.entries(props);
      const domProps: PartInput = Object.fromEntries(
        entries.filter(([prop]) => !isOptionProp(prop)),
      );
      const optionProps = Object.fromEntries(entries.filter(([prop]) => isOptionProp(prop)));
      // Parts read this render's options from context; keep the owner while no option changed,
      // so a parent re-render (new children, DOM props) doesn't re-render every part. Only option
      // props are read as options, so a kept owner's other props are never read.
      const [kept, setKept] = useState(() => ({
        owner: { handle, options: props },
        options: optionProps,
      }));
      const same = shallowEqual(kept.options, optionProps);
      if (!same) setKept({ owner: { handle, options: props }, options: optionProps });
      const testId = props['data-testid'];
      const element = useSlot(handle, part, props, domProps, testId, props, true);
      const current = same ? kept.owner : { handle, options: props };
      return (
        <OwnerContext value={current}>
          <DepthContext value={depth}>
            <shared.Owner value={current}>
              <shared.Depth value={depth}>
                <ScopeContext value={NO_SCOPE}>
                  <TestIdProvider value={testId}>{element}</TestIdProvider>
                </ScopeContext>
              </shared.Depth>
            </shared.Owner>
          </DepthContext>
        </OwnerContext>
      );
    };
    const provides = scopeSlots.includes(slot);
    const Part = (own: PartInput) => {
      const owner = useOwner();
      const scope = useContext(ScopeContext);
      const testId = useTestId(slot, own['data-testid']);
      if (!owner) {
        throw devError('WDS-B026', `[behaviors] ${displayName} must be inside <${name}Root>`);
      }
      const props = inherit(own, def.props?.specs, scope, name, displayName);
      const element = useSlot(owner.handle, part, props, own, testId, owner.options, false);
      if (!provides) return element;
      return <ScopeContext value={{ ...scope, [slot]: props }}>{element}</ScopeContext>;
    };

    Root.displayName = displayName;
    Part.displayName = displayName;
    const Component = slot === 'root' ? Root : Part;
    if (slot === 'root') root = Root;
    else parts[pascal(slot)] = Part;
    const info = PARTS_INFO.get(primitive) ?? [];
    if (!info.some(known => known.displayName === displayName)) {
      info.push({
        slot,
        displayName,
        dataSlot: part.dataSlot ?? slotName(primitive.name, slot),
        set: name,
        component: Component,
      });
    }
    PARTS_INFO.set(primitive, info);
  }
  function useRoot<T>(select: (state: S, api: A, id: SlotView<A>['id']) => T): T | undefined {
    const owner = useOwner();
    const store = owner?.handle.instance.store;
    const read = () => store?.get();
    const stored = useSyncExternalStore(store?.subscribe ?? NO_SUBSCRIBE, read, read);
    if (!owner || stored === undefined) return undefined;
    const { handle, options } = owner;
    const id = (slot: string, key?: string) => slotId(handle.instance.id, options, slot, key);
    return select(readState(primitive, stored, options), handle.api, id);
  }
  const all = Object.assign({}, parts, root && { Root: root }, { useRoot });
  if (!isParts<O, E, Slots, A>(all, elements)) throw new Error(primitive.name);
  return { parts: all, raw: { root, parts } };
}
