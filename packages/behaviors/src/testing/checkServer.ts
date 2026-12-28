// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Checks a primitive renders on a server: creating it reads no DOM, clock or
// randomness, and every part's attributes read state alone. Ours: our kernel
// has no part objects, so each slot renders from its definition the way
// `mount` does (`slotAttrs`, `present`, `hostAttrs`), from the state with the
// options over it, read before the slot renders so that read isn't the slot's;
// attributes are React's, written as HTML the way React writes them.
import { type Primitive, readState } from '../kernel/definePrimitive';
import { slotId } from '../kernel/ids';
import { isRecord, prop } from '../kernel/narrow';
import { slotAttrs } from '../kernel/slotAttrs';
import type { SlotView } from '../kernel/types';
import { type MarkupNode, parseMarkup, slotOfTag } from './markup';
import { domName, hostAttrs, kebab } from './mount';
import { slotProps, slotSchema, tagOf } from './schema';

let checked = 0;

const stopped = (error: unknown) =>
  String(prop(error, 'message')).endsWith("isn't available on a server.");

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A style object is written as CSS text.
const cssText = (style: Record<string, unknown>) =>
  Object.entries(style)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([property, value]) => `${kebab(property)}: ${String(value)}`)
    .join('; ');

// Ours: React's rules: `className` is `class`, `aria-*`/`data-*` write `true`
// and `false` as text, other booleans are bare or left out.
function toHtml(tag: string, attributes: Record<string, unknown>, children: string) {
  const { style, ...rest } = attributes;
  if (isRecord(style)) {
    rest.style = cssText(style);
  } else if (style !== undefined) {
    rest.style = style;
  }
  const written = Object.entries(rest)
    .map(([name, value]) => [domName(name), value] as const)
    .filter(
      ([name, value]) =>
        value !== undefined &&
        value !== null &&
        (value !== false || /^(aria|data)-/.test(name)) &&
        typeof value !== 'function',
    )
    .map(([name, value]) =>
      value === true && !/^(aria|data)-/.test(name)
        ? ` ${name}`
        : ` ${name}="${escapeHtml(String(value))}"`,
    )
    .join('');
  return `<${tag}${written}>${children}</${tag}>`;
}

// Runs `read` with the DOM, the clock and randomness unavailable: each read
// is recorded as `what`, and the clock and randomness throw.
function isolated<T>(what: (reading: string) => void, read: () => T) {
  const restores: (() => void)[] = [];
  const replace = (target: object, name: string, replacement: PropertyDescriptor) => {
    const saved = Object.getOwnPropertyDescriptor(target, name);
    Object.defineProperty(target, name, { configurable: true, ...replacement });
    restores.push(() =>
      saved ? Object.defineProperty(target, name, saved) : Reflect.deleteProperty(target, name),
    );
  };
  const stop = (name: string) => () => {
    what(`reads the clock or randomness (\`${name}\`)`);
    throw new Error(`${name} isn't available on a server.`);
  };
  const globals = [
    'document',
    'window',
    'navigator',
    'location',
    'localStorage',
    'sessionStorage',
    'matchMedia',
  ];
  // A browser's own `document` and `window` can't be replaced, so there only the rest are hidden.
  for (const name of globals) {
    if (Object.getOwnPropertyDescriptor(globalThis, name)?.configurable !== false) {
      replace(globalThis, name, {
        get() {
          what(`reads \`${name}\``);
        },
      });
    }
  }
  replace(Date, 'now', { writable: true, value: stop('Date.now') });
  // `new Date()` reads the clock without `Date.now`; a date from a value doesn't.
  const date = new Proxy(Date, {
    apply: stop('Date()'),
    construct: (target, args, newTarget) =>
      args.length ? Reflect.construct(target, args, newTarget) : stop('new Date()')(),
  });
  replace(globalThis, 'Date', { writable: true, value: date });
  if (globalThis.performance) {
    replace(performance, 'now', { writable: true, value: stop('performance.now') });
  }
  replace(Math, 'random', { writable: true, value: stop('Math.random') });
  if (globalThis.crypto) {
    for (const name of ['randomUUID', 'getRandomValues']) {
      replace(crypto, name, { writable: true, value: stop(`crypto.${name}`) });
    }
  }
  try {
    return read();
  } finally {
    for (const restore of restores.reverse()) restore();
  }
}

/**
 * Renders a primitive's parts from markup the way a server does. Checks that
 * creating the instance reads no browser global, clock or randomness, and that
 * each part's attributes and presence read none of those nor options.
 * A pass rules out those reads as a cause of server and client HTML differing;
 * it doesn't run a framework's hydration. Markup is `mount`'s. Needs no DOM.
 * Returns the HTML; throws one error that lists every problem.
 *
 * @example
 * const html = checkServer(tabs, { defaultValue: 'a' }, '<root><list><trigger value="a">A</trigger></list></root>')
 *
 * @experimental
 */
function checkServer<O, S, A, Slots>(
  primitive: Primitive<O, S, A, Slots>,
  options: O,
  markup: string,
): string {
  const id = `server-${++checked}`;
  const problems = new Set<string>();
  let rendering = '';
  // Options read while a part renders are recorded, by key.
  // Real options are an object; anything else has no keys to watch.
  const watched: O = !isRecord(options)
    ? options
    : new Proxy(
        { ...options },
        {
          get(target, key) {
            if (rendering && typeof key === 'string') {
              problems.add(`${rendering} reads option \`${key}\``);
            }
            return prop(target, key);
          },
        },
      );
  const fail = () =>
    new Error(
      `checkServer found ${problems.size} problem${problems.size === 1 ? '' : 's'}:\n- ${[...problems].join('\n- ')}`,
    );
  // Never connected, as on a server: nothing should hear an instance that only renders HTML.
  const instance = isolated(
    what => problems.add(`creating it ${what}`),
    () => {
      try {
        return primitive.create(watched, id);
      } catch (error) {
        throw stopped(error) ? fail() : error;
      }
    },
  );
  const { api } = instance;
  // The instance's own primitive, typed with its slots.
  const { slots } = instance.primitive.config;
  const schema = slotSchema(slots);
  let count = 0;

  function render(
    node: MarkupNode | string,
    around: Record<string, Record<string, unknown>>,
  ): string {
    if (typeof node === 'string') {
      return escapeHtml(node);
    }
    const named = slotOfTag(node.tag, slots);
    const own = schema[named];
    const def = slots[named];
    if (!own || !def) {
      const inner = node.children.map(child => render(child, around)).join('');
      return toHtml(node.tag, Object.fromEntries(node.attributes), inner);
    }
    const slot = named;
    const { props, extra, as } = slotProps(own, node.attributes, around, () => {
      count += 1;
      return `${id}-${slot}-${count}`;
    });
    const ownKey = slot === 'root' ? undefined : (props.value ?? props.id);
    // oxlint-disable-next-line typescript/no-base-to-string -- keyed as `createParts` keys it: React's String() of the prop
    const key = ownKey === undefined ? undefined : String(ownKey);
    const given = Object.fromEntries(extra);
    const state = readState(primitive, instance.store.get(), options);
    const view: SlotView<A> = {
      id: (part, partKey) => slotId(id, options, part, partKey),
      key,
      props,
      api,
    };
    rendering = `\`${slot}\`${key === undefined ? '' : ` "${key}"`}`;
    const report = (what: string) => problems.add(`${rendering} ${what}`);
    const rendered = isolated(report, () => {
      try {
        return {
          attributes: slotAttrs(primitive.name, slot, def, state, view, given),
          shown: def.present?.(state, view) !== false,
        };
      } catch (error) {
        // A read this check stopped was reported already; render on, so parts inside are checked too.
        if (!stopped(error)) {
          report(`throws while rendering: ${String(prop(error, 'message'))}`);
        }
        return { attributes: {}, shown: true };
      }
    });
    rendering = '';
    if (!rendered.shown) {
      return '';
    }
    const inner = node.children.map(child => render(child, { ...around, [slot]: props })).join('');
    const tag = as ?? tagOf(rendered.attributes);
    return toHtml(tag, { ...given, ...hostAttrs(def, rendered.attributes, tag) }, inner);
  }

  const html = parseMarkup(markup)
    .map(node => render(node, {}))
    .join('');
  if (problems.size) {
    throw fail();
  }
  return html;
}

export { checkServer };
