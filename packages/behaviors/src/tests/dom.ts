// Test-only narrowing, so tests never cast what they find: each helper checks and throws a clear
// error when the value is missing or of another kind. Outside the build, like all of `src/tests`.

/** A class, abstract ones included: `HTMLInputElement`, `Element`, `KeyboardEvent`. */
type Class<T> = abstract new (...args: never[]) => T;

/** `value` as a `type`, else a thrown error naming `what`: `ofType(el, HTMLInputElement)`. */
export function ofType<T>(value: unknown, type: Class<T>, what = 'value'): T {
  if (value instanceof type) return value;
  const got = value === null || value === undefined ? String(value) : value.constructor.name;
  throw new Error(`Expected ${what} to be a ${type.name}, got ${got}`);
}

/** `value` unless it is `null` or `undefined`, for `list[0]`, `map.get(key)` and the like. */
export function defined<T>(value: T | null | undefined, what = 'value'): T {
  if (value === null || value === undefined) throw new Error(`Expected ${what} to be defined`);
  return value;
}

/** The element with `data-testid={id}` under `root`, as a `type`: `byTestId('x', HTMLInputElement)`. */
export function byTestId<T extends Element>(
  id: string,
  type: Class<T>,
  root: ParentNode = document,
): T {
  return ofType(root.querySelector(`[data-testid="${id}"]`), type, `[data-testid="${id}"]`);
}

/** The first `selector` match under `root`, as a `type`: `query(root, 'input', HTMLInputElement)`. */
export function query<T extends Element>(root: ParentNode, selector: string, type: Class<T>): T {
  return ofType(root.querySelector(selector), type, selector);
}

/** Every `selector` match under `root`, each as a `type`. */
export function queryAll<T extends Element>(
  root: ParentNode,
  selector: string,
  type: Class<T>,
): T[] {
  return [...root.querySelectorAll(selector)].map(el => ofType(el, type, selector));
}
