// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
import { DEV, devWarn } from '#dev';

import { prop } from './narrow';
import type { PrimitiveContext } from './types';

const attach = /* @__PURE__ */ Symbol.for('wds.controller.attach@1');
const detach = /* @__PURE__ */ Symbol.for('wds.controller.detach@1');
const attached = /* @__PURE__ */ Symbol.for('wds.controller.attached@1');

/**
 * Whether a controller drives an instance now, like an alert dialog the app
 * rendered for `confirm()`. Hidden behind a symbol, like attaching.
 * @experimental
 */
export function isControllerAttached(controller: unknown): boolean {
  return !!prop(controller, attached);
}

type Subscribe = (listener: () => void) => () => void;

// An api's own `subscribe`, called on the api, if it has one.
function subscribeOf(api: unknown): Subscribe | undefined {
  const own = prop(api, 'subscribe');
  if (typeof own !== 'function') return undefined;
  return listener => {
    const stop: unknown = own.call(api, listener);
    return () => {
      if (typeof stop === 'function') stop();
    };
  };
}

// Hands an instance's api to a controller, with what its `subscribe` listens to (ours: the store,
// when the api has no `subscribe`). Hidden behind a symbol, so the controller's public surface is
// only its methods.
function attachController(controller: unknown, api: unknown, subscribe?: Subscribe) {
  const run = prop(controller, attach);
  if (typeof run === 'function') run(api, subscribe);
}

// Takes an instance's api back from a controller, if it's still the one attached.
function detachController(controller: unknown, api: unknown) {
  const run = prop(controller, detach);
  if (typeof run === 'function') run(api);
}

// A render on the server or before mount calls methods before anything attaches.
// Other names stay undefined, so `await` or a framework never takes the
// controller for a promise, a ref or a React element.
const methodName = (key: PropertyKey) =>
  typeof key === 'string' &&
  /^[a-z]/.test(key) &&
  !/^(internal|then|toJSON)$/.test(key) &&
  !(key in {});

// Reads like `isOpen()` render before mount on purpose, so only verbs warn.
const isRead = (key: PropertyKey) =>
  typeof key === 'string' && /^(?:(?:is|get|has|can)[A-Z]|payload$)/.test(key);

/**
 * What every controller has besides its api's methods.
 * @experimental
 */
export interface ControllerSubscription {
  /**
   * Calls `listener` whenever the attached instance changes, and when an instance attaches or
   * leaves. Kept across instances, so one added before anything attaches hears it attach.
   * Returns a function that stops it.
   */
  subscribe: (listener: () => void) => () => void;
}

/**
 * A handle created outside any component and passed as the `controller` option.
 * Calls go to the instance it is attached to. Before it attaches, and once that
 * instance is gone, its methods do nothing and return undefined. Development
 * builds warn once for each action called before it first attaches, like
 * `open()`, but not for reads like `isOpen()`. A method read earlier calls the
 * instance attached when it's called. An api's `internal` is for adapters, so a
 * controller never hands it out.
 * @experimental
 */
export function createController<Api extends object>(): Api & ControllerSubscription {
  let current: Api | undefined;
  let currentSubscribe: Subscribe | undefined;
  let hasAttached = false;
  // One function per method, kept across reads, which calls the method of
  // whichever instance is attached when it's called.
  const methods = new Map<PropertyKey, (...args: unknown[]) => unknown>();
  const read = (key: PropertyKey) => (key === 'internal' ? undefined : prop(current, key));
  const forward = (key: PropertyKey) => {
    let method = methods.get(key);
    if (method) return method;
    let warned = false;
    method = (...args: unknown[]) => {
      const value = read(key);
      if (typeof value === 'function') return value.apply(current, args);
      if (DEV && !hasAttached && !warned && !isRead(key)) {
        warned = true;
        devWarn(
          'WDS-B030',
          `[behaviors] ${String(key)}() was called before its component attached and did nothing.`,
        );
      }
    };
    methods.set(key, method);
    return method;
  };
  const memberOf = (key: PropertyKey) => {
    if (!current) return methodName(key) ? forward(key) : undefined;
    const value = read(key);
    return typeof value === 'function' ? forward(key) : value;
  };
  const isMember = (key: PropertyKey) =>
    key !== 'internal' && !!current && Object.hasOwn(current, key);

  // Listeners stay with the controller, so one added before an instance
  // attaches hears it attach, and keeps hearing whichever instance has it.
  const listeners = new Map<() => void, (() => void) | undefined>();
  const listen = (listener: () => void) => currentSubscribe?.(listener);
  const relisten = () =>
    listeners.forEach((stop, listener) => {
      stop?.();
      listeners.set(listener, listen(listener));
      listener();
    });
  function subscribe(listener: () => void) {
    if (!listeners.has(listener)) listeners.set(listener, listen(listener));
    return () => {
      listeners.get(listener)?.();
      listeners.delete(listener);
    };
  }
  // A target without a prototype, so a framework's proxy never asks `has` before anything attaches.
  return new Proxy(Object.create(null) as Api & ControllerSubscription, {
    get(_, key) {
      if (key === attach) {
        return (api: Api, given?: Subscribe) => {
          current = api;
          // An older copy passes no `subscribe`: the api's own, if it has one.
          currentSubscribe = given ?? subscribeOf(api);
          if (DEV) hasAttached = true;
          relisten();
        };
      }
      if (key === attached) return current !== undefined;
      if (key === detach) {
        return (api: Api) => {
          if (current !== api) return;
          current = undefined;
          currentSubscribe = undefined;
          relisten();
        };
      }
      if (key === 'subscribe') return subscribe;
      return memberOf(key);
    },
    has: (_, key) => isMember(key),
    ownKeys: () => (current ? Reflect.ownKeys(current).filter(isMember) : []),
    getOwnPropertyDescriptor: (_, key) =>
      isMember(key) ? { value: memberOf(key), enumerable: true, configurable: true } : undefined,
  });
}

/**
 * Lets the controller passed as the `controller` option drive `api`. The instance attaches it
 * while connected (upstream `whenKept`), so a framework that creates and discards instances never
 * leaves a controller stale, and an instance that disconnects (unmount, a hidden `<Activity>`)
 * detaches unless another has attached since, until it connects again.
 * @internal
 */
export function connectController(
  ctx: Pick<PrimitiveContext<unknown, unknown>, 'options' | 'onConnect' | 'onOptions' | 'store'>,
  api: unknown,
) {
  // C8: the api's own `subscribe`, else the instance's store.
  const subscribe = subscribeOf(api) ?? ctx.store.subscribe;
  const controllerOf = () => prop(ctx.options(), 'controller');
  let current = controllerOf();
  let kept = false;
  ctx.onConnect(() => {
    kept = true;
    attachController(current, api, subscribe);
    return () => {
      kept = false;
      detachController(current, api);
    };
  });
  ctx.onOptions(() => {
    const controller = controllerOf();
    // Options handed over again with the same controller leave it be, so a
    // render of one instance never takes it from another that attached since.
    if (controller === current) return;
    // Swapped for another, the old controller lets go, unless another instance has it now.
    detachController(current, api);
    current = controller;
    if (kept) attachController(controller, api, subscribe);
  });
}
