// A primitive closed over with its options and markup, so a table of
// primitives of every type runs the same checks (R330).
import type { Primitive } from '../kernel/definePrimitive';
import { checkDirection } from './checkDirection';
import { checkServer } from './checkServer';
import { type Mounted, mount } from './mount';

/**
 * A primitive ready to check: `server()` is `checkServer`, `direction()` is
 * `checkDirection` and `mount()` is `mount`, each with the fixture's options
 * and markup. `keys` are the horizontal keys it answers, empty when it has none.
 * @experimental
 */
export type PrimitiveFixture = {
  name: string;
  keys: string[];
  server(): string;
  direction(): Promise<void>;
  mount(): Mounted<unknown, unknown>;
};

/**
 * Closes a primitive over its options and markup (`mount`'s), for tables of
 * primitives of different types.
 *
 * @example
 * const tabsFixture = fixture(tabs, { defaultValue: 'a' }, markup, ['ArrowRight', 'ArrowLeft', 'Home', 'End'])
 * tabsFixture.server()
 *
 * @experimental
 */
export function fixture<O, S, A, Slots>(
  primitive: Primitive<O, S, A, Slots>,
  options: O,
  markup: string,
  keys: string[] = [],
): PrimitiveFixture {
  return {
    name: primitive.name,
    keys,
    server: () => checkServer(primitive, options, markup),
    direction: () => checkDirection(primitive, options, markup),
    mount: () => mount(primitive, options, markup),
  };
}
