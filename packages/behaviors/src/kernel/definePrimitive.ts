import { createStore } from './store';
import type { PrimitiveContext, SlotDefinition, Store } from './types';

export interface PrimitiveConfig<O, S, A, Slots extends Record<string, SlotDefinition<S, A>>> {
  name: string;
  state(options: O): S;
  sync?(options: O): Partial<S>;
  controlled?: (keyof S & string)[];
  api(ctx: PrimitiveContext<O, S>): A;
  slots: Slots;
}

export interface Instance<O, S, A> {
  id: string;
  store: Store<S>;
  api: A;
  setOptions(options: O): void;
  destroy(): void;
}

export interface Primitive<O, S, A, Slots> {
  name: string;
  config: PrimitiveConfig<O, S, A, Slots & Record<string, SlotDefinition<S, A>>>;
  create(options: O, id: string): Instance<O, S, A>;
}

export function definePrimitive<O, S, A, Slots extends Record<string, SlotDefinition<S, A>>>(
  config: PrimitiveConfig<O, S, A, Slots>,
): Primitive<O, S, A, Slots> {
  const primitive: Primitive<O, S, A, Slots> = {
    name: config.name,
    config,
    create(initialOptions, id) {
      let options = initialOptions;
      const cleanups: (() => void)[] = [];
      const store = createStore<S>(readState(primitive, config.state(options), options));
      const api = config.api({
        id,
        store,
        options: () => options,
        onDestroy: cleanup => cleanups.push(cleanup),
      });
      return {
        id,
        store,
        api,
        setOptions(next) {
          options = next;
          if (config.sync) store.set(config.sync(next));
        },
        destroy() {
          for (const cleanup of cleanups.splice(0)) cleanup();
        },
      };
    },
  };
  return primitive;
}

/** The state to render: `stored` with `sync(options)` over it. Pure, so the adapter can call it in render. */
export function readState<O, S>(
  primitive: Primitive<O, S, unknown, unknown>,
  stored: S,
  options: O,
): S {
  const synced = primitive.config.sync?.(options);
  return synced ? { ...stored, ...synced } : stored;
}
