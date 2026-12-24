// Honest narrowing for code that reads values whose type the compiler can't know: options,
// apis and controllers passed through generic plumbing, cross-bundle globals.

/** Whether `value` is a non-null object, so each of its keys reads as `unknown`. @internal */
export const isRecord = (value: unknown): value is Record<PropertyKey, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Whether `key` is an own key of `table`, a `satisfies`-typed table of a union's members, so it is
 * one of them. @internal
 */
export const isKeyOf = <T extends object>(table: T, key: PropertyKey): key is keyof T =>
  Object.hasOwn(table, key);

/** `value[key]` when `value` is an object, else `undefined`. @internal */
export const prop = (value: unknown, key: PropertyKey): unknown =>
  isRecord(value) ? value[key] : undefined;

/**
 * The value every bundle shares on `globalThis` under `Symbol.for(key)`: the one there when `is`
 * accepts it, else a new one from `create`, stored for the next reader. `is` checks the record's
 * shape (its fields, a `Map`, a `Set`); what the containers hold can't be checked at runtime and
 * is the versioned key's protocol: a copy that changes it bumps the key. @internal
 */
export function shared<T>(key: string, is: (value: unknown) => value is T, create: () => T): T {
  const symbol = Symbol.for(key);
  const found = prop(globalThis, symbol);
  if (is(found)) return found;
  const made = create();
  Reflect.set(globalThis, symbol, made);
  return made;
}

/**
 * The window whose DOM classes `node` is made of (an iframe's own), else this one, for a check
 * that holds across frames: `target instanceof viewOf(el).HTMLElement`. @internal
 */
export const viewOf = (node: Node | null | undefined): typeof globalThis =>
  node?.ownerDocument?.defaultView ?? globalThis;

/**
 * The element an id names in the tree `el` is in, so one inside a shadow root is found.
 * @internal
 */
export function byId(el: Element, id: string): Element | null {
  const root = el.getRootNode();
  const view = viewOf(el);
  return root instanceof view.Document || root instanceof view.DocumentFragment
    ? root.getElementById(id)
    : null;
}

/**
 * Whether `event` is a press: a click (`MouseEvent`, a `PointerEvent` too) or a key
 * (`KeyboardEvent`), told by their own fields so an event of another frame passes. @internal
 */
export const isPressEvent = (event: Event): event is MouseEvent | KeyboardEvent =>
  'button' in event || 'key' in event;

/**
 * `event.target` as an element of whichever frame it is in, else `null`: checked against the frame
 * of `near` (an element the handler knows), the event's own window and this one. @internal
 */
export function targetElement(event: UIEvent, near?: Node | null): Element | null {
  const { target } = event;
  for (const view of [viewOf(near), event.view?.document.defaultView ?? globalThis]) {
    if (target instanceof view.Element) return target;
  }
  return null;
}
