// Ported from UI SDK (vercel-labs/ui, 220c1a0), Apache-2.0; modified.
// The agent bridge: every live component on the page, read and driven through
// its own api, so an AI agent operates the UI without a screenshot, a page
// snapshot or a click. It shares `observe`'s registry, which hears instances
// through the kernel's `watchers` once either entry is imported, and reports
// each change it makes with the source `"agent"`. The marks an app writes on
// its elements decide what an agent may do alone (`./marks`).
// Ours: a primitive's `agent` key names its actions as adapters over its api
// (no verb guessing, D1) and can add readings (`read`, D3); `source` reads
// `data-review-loc` only (D6); a component carries its root part's
// `data-testid`. `snapshot` and `query` are here; `act` follows (Task 12).

import { accessibleName } from '../kernel/accessibleName';
import type { Instance } from '../kernel/definePrimitive';
import { DEV } from '../kernel/dev';
import { fieldsetDisabled, isDisabledElement } from '../kernel/disabled';
import { foldText } from '../text/match';
import { confirmOf, textOf } from './marks';
import {
  type Bound,
  bound,
  componentLabel,
  type Entry,
  entries,
  install,
  listen,
  type ObservedChange,
  offPage,
  remember,
  retire,
  rowOf,
  stateKeys,
} from './registry';

type PrimitiveInstance = Instance<unknown, unknown, unknown>;

/**
 * One component as an agent sees it.
 * @stable
 */
type AgentComponent = {
  /** What a step's `ref` and `query`'s `within` take. Stable while the component stays on the page. */
  ref: string;
  /** The component, like `"select"`. */
  component: string;
  /** Its accessible name, from its label or its element. */
  label?: string;
  /** Other text on its row, like the name beside a member's menu. */
  row?: string;
  /** Its root part's `data-testid`, when the app gave it one: a ref that survives copy changes. */
  testId?: string;
  /** Its value, checked or open state, and more it reports, like `min` and `max`. */
  [state: string]: unknown;
  /** The items it takes, like a radio group's, when they're on the page or few. `query` finds the rest. */
  items?: { value: string; label: string }[];
  /** Text it shows, like a dialog's title and description. */
  text?: string[];
  /** Buttons inside it, for `press`, like a dialog's Cancel and Delete. */
  buttons?: string[];
  /** Whether a button's action is running, like a save. */
  pending?: boolean;
  /** Why a button's action failed. */
  error?: string;
  /** What `data-agent-confirm` says it does, when a person must make its change. */
  confirm?: string;
  /** True for a component that left the page, like a closed tab's field, with the state it had. */
  offPage?: boolean;
  /**
   * Where the app writes it, like `"components/header.tsx:24"`. Development builds
   * only, from a `data-review-loc` attribute on it or an element around it.
   */
  source?: string;
  /** The api methods it takes now. None while it's disabled or read-only. */
  actions: string[];
};

/**
 * A step an agent asks to run, resolved to its component, for `allow` to decide.
 * @stable
 */
type AgentAction = {
  ref: string;
  component: string;
  label?: string;
  /** One of the component's `actions`, like `"setValue"`, or `"press"` with the button's text, if any, as its argument. */
  action: string;
  args: unknown[];
  /** What `data-agent-confirm` says the step does, when a person must approve it. */
  confirm?: string;
};

/**
 * Whether a step may run, given its component. Return false, or a promise of false, to refuse it.
 * @stable
 */
type Allow = (step: AgentAction, context: { signal: AbortSignal }) => boolean | Promise<boolean>;

// State worth showing beside the controlled keys.
const shown = ['min', 'max', 'step', 'placeholder', 'query', 'multiple', 'required', 'errors'];

// An item's value as a key: the component's own, like a list's `itemToValue`, else an object by its
// contents, since every object reads "[object Object]".
const keyOf = (value: unknown) =>
  value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value);
const internalOf = (instance: PrimitiveInstance) =>
  (
    instance.api as {
      internal?: {
        keyOf?: (value: unknown) => string;
        elementOf?: (key: string) => Element | undefined;
      };
    }
  ).internal;
const keyFor = (instance: PrimitiveInstance) => internalOf(instance)?.keyOf ?? keyOf;

// A list's items as data, like a select's `items`, flattened out of groups and a tree's branches.
function fromData(items: unknown, disabled?: Set<string>, key = keyOf, known?: Set<string>) {
  if (!Array.isArray(items)) {
    return;
  }
  const out: { value: string; label: string }[] = [];
  const add = (item: unknown) => {
    if (typeof item === 'string') {
      out.push({ value: item, label: item });
      known?.add(key(item));
    } else if (item && typeof item === 'object') {
      const entry = item as {
        type?: string;
        items?: unknown[];
        children?: unknown[];
        value?: unknown;
        label?: string;
        disabled?: boolean;
      };
      if (entry.type === 'group') {
        entry.items?.forEach(add);
      } else if (entry.type !== 'separator') {
        out.push({ value: String(entry.value), label: entry.label ?? '' });
        known?.add(key(entry.value));
        if (entry.disabled === true) {
          disabled?.add(key(entry.value));
        }
        // A tree's branches, whose rows aren't rendered while they're closed.
        entry.children?.forEach(add);
      }
    }
  };
  items.forEach(add);
  return out;
}

// A component's items as data, from its state's `items` unless its `agent` key says where they are.
function dataOf(
  entry: Entry,
  instance: PrimitiveInstance,
  disabled?: Set<string>,
  known?: Set<string>,
) {
  const state = instance.store.get();
  return fromData(
    entry.agent?.items?.(instance.api, state) ?? (state as { items?: unknown }).items,
    disabled,
    keyFor(instance),
    known,
  );
}

// The api methods an agent may call: the ones its `agent` key names. Ours: adapters, no guessing (D1).
const actionsOf = (entry: Entry) => Object.keys(entry.agent?.actions ?? {});

// Whether a step's action works on a component: press on any, else one of its adapters (D1).
const can = (entry: Entry, action: string) =>
  action === 'press' || Object.hasOwn(entry.agent?.actions ?? {}, action);

// A button's text, else its accessible name, like "Close" for an icon-only ×, but
// not one read from inside `data-agent-hidden`, which never reaches the agent.
const textOrName = (el: Element) =>
  textOf(el) || (el.querySelector('[data-agent-hidden]') ? '' : accessibleName(el));

// The items on the page, named by their trigger when they have one, like an
// accordion's sections, else by their text.
function renderedItems(parts: Bound[]) {
  const items = parts.filter(
    part =>
      part.key &&
      (part.slot === 'item' ||
        part.slot === 'tab' ||
        (part.slot === 'root' && part.el.getAttribute('role') === 'radio')),
  );
  const nested = items.map(part => part.el);
  return items.map(part => {
    const el =
      parts.find(other => other.slot === 'trigger' && other.key === part.key)?.el ?? part.el;
    return { value: part.key, label: textOf(el, nested) || accessibleName(el) };
  });
}

// Whether an element shows, as far as the browser can tell, and isn't hidden
// from screen readers, like a decorative avatar. Without `checkVisibility`, a
// `hidden` ancestor hides it.
const isShown = (el: HTMLElement) =>
  (el.checkVisibility?.() ?? !el.closest('[hidden]')) && !el.closest('[aria-hidden="true"]');

// Buttons and menu items inside the component's elements, like a dialog's
// Cancel and Delete or a menu's Remove, visible, not inert and not inside
// `data-agent-hidden`.
function buttonsOf(parts: Bound[]) {
  const found = new Set<HTMLElement>();
  for (const part of parts) {
    for (const el of part.el.querySelectorAll<HTMLElement>(
      'button, [role=button], [role^=menuitem]',
    )) {
      if (el.checkVisibility?.() !== false && !el.closest('[inert], [data-agent-hidden]')) {
        found.add(el);
      }
    }
  }
  return [...found];
}

const rootOf = (parts: Bound[]) => parts.find(part => part.slot === 'root' && !part.key)?.el;

// The button a component is, like a Button's root, which `press` presses with no text.
function ownButton(parts: Bound[]) {
  const root = rootOf(parts);
  if (root && (root.tagName === 'BUTTON' || root.getAttribute('role') === 'button')) {
    return root;
  }
}

// The triggers a closed popup shares between many buttons, like an Edit dialog
// opened from every row, each pressed by its own text, so its click and payload run.
function triggersOf(parts: Bound[]) {
  const triggers = parts.filter(part => part.slot === 'trigger' && isShown(part.el));
  return triggers.length > 1 ? triggers.map(part => part.el) : [];
}

// Ours: a fieldset's `disabled` read from the tree too (`fieldsetDisabled`), as a form control's.
const isOffField = (el: Element) =>
  el.matches(':disabled') ||
  (el.matches('button, input, select, textarea') && fieldsetDisabled(el));

// The root part counts a group around the component, like a toggle's in a
// disabled toggle group. Ours: read from the root's element (`isDisabledElement`),
// since our parts hold no state of their own.
function isComponentDisabled(state: Record<string, unknown>, parts: Bound[]) {
  if (state.disabled === true || state.formDisabled === true || state.readOnly === true) {
    return true;
  }
  const root = parts.find(part => /^(root|group|set)$/.test(part.slot) && !part.key);
  if (root && isDisabledElement(root.el)) {
    return true;
  }
  const button = ownButton(parts);
  if (button && (isDisabledElement(button) || fieldsetDisabled(button))) {
    return true;
  }
  // A disabled fieldset disables a native root, like a Button's, and every field a component holds,
  // like a DatePicker's inputs. One disabled radio, or a stepper button at its max, leaves it usable.
  const native = rootOf(parts);
  const fields = parts.filter(part => part.el.matches('input, textarea, select'));
  return (
    (!!native && isOffField(native)) ||
    (fields.length > 0 && fields.every(part => isOffField(part.el)))
  );
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

// The most components one `snapshot` or `query` returns, so a page with a
// menu on every row of a long table doesn't fill the model's context.
const limit = 100;

// The last entry of a list cut short, shaped like a component so the list
// keeps one type: how many were left out, and the tool that finds them.
const moreOf = (more: number) => {
  const entry: AgentComponent = {
    ref: 'more',
    component: 'more',
    more,
    use: 'query',
    actions: [],
  };
  return entry;
};

// Text as a name compares: as lists fold typing, so "lodz" finds "Łódź", and ß as
// "ss", which lists can't do since they keep each character in place for highlighting.
const fold = (text: string) => foldText(text.replace(/[ßẞ]/g, 'ss'));

// Folded text as its words between single spaces, with one at each end, so a match lands on whole words.
const wordsOf = (text: string) => ` ${fold(text)} `.replace(/[^\p{L}\p{N}]+/gu, ' ');

// A component's ref with what names it, so an agent can pick between look-alikes: `c3 Admin (Jane Doe)`.
const described = (entry: Entry) =>
  [entry.ref, entry.label, entry.row && `(${entry.row})`].filter(Boolean).join(' ');

// A password, card or one-time code, or a field inside `data-agent-secret`, shows only whether it's filled, never what it holds.
const redact = (entry: Entry, value: unknown) =>
  entry.secret && value !== '' && value != null ? '[redacted]' : value;

// Ours: `data-review-loc` only (D6).
function sourceOf(parts: Bound[]) {
  for (const { el } of parts) {
    const stamped = el.closest('[data-review-loc]')?.getAttribute('data-review-loc');
    if (stamped) {
      return stamped;
    }
  }
}

function describe(entry: Entry, instance: PrimitiveInstance, parts: Bound[]) {
  const state = instance.store.get() as Record<string, unknown>;
  const api = instance.api as Record<string, unknown>;
  const out: AgentComponent = {
    ref: entry.ref,
    component: entry.component,
    actions: [],
  };
  const label = componentLabel(parts);
  if (label) {
    out.label = label;
  }
  const row = rowOf(parts);
  if (row) {
    out.row = row;
  }
  const testId = rootOf(parts)?.getAttribute('data-testid');
  if (testId) {
    out.testId = testId;
  }
  const source = DEV ? sourceOf(parts) : undefined;
  if (source) {
    out.source = source;
  }
  for (const key of stateKeys(entry, state)) {
    if (key in state) {
      out[key] = redact(entry, state[key] ?? null);
    }
  }
  // Ours: what the `agent` key reads, like a native field's value from its element (D3).
  for (const [key, value] of Object.entries(entry.agent?.read?.(state, instance.api) ?? {})) {
    out[key] = redact(entry, value ?? null);
  }
  // A reading nothing sets, like a progress bar's 2 of `max` 4.
  if (!('value' in out) && 'value' in state && typeof api.setValue !== 'function') {
    out.value = redact(entry, state.value ?? null);
  }
  // The rest only when they say something, like `required: true`. A secret
  // field's search text and errors can repeat its value.
  for (const key of shown) {
    const value = state[key];
    const empty = value === '' || value == null || value === false;
    if (empty || (typeof value === 'object' && !Object.keys(value).length)) {
      continue;
    }
    if (entry.secret && key === 'query') {
      out[key] = '[redacted]';
    } else if (entry.secret && key === 'errors' && Array.isArray(value)) {
      out[key] = value.map(() => '[redacted]');
    } else {
      out[key] = value;
    }
  }
  // A button's action while it runs, and why it failed.
  if (state.pending === true) {
    out.pending = true;
  }
  if (state.error != null) {
    out.error = entry.secret ? '[redacted]' : messageOf(state.error);
  }
  // The items its actions take: the ones on the page, else its data when
  // they're few, and through `query` when they may be many.
  const opens = typeof api.setOpen === 'function';
  if (typeof api.setValue === 'function' || entry.agent?.items) {
    const rendered = opens ? [] : renderedItems(parts);
    const data = rendered.length ? undefined : dataOf(entry, instance);
    const items = data ? (data.length <= 10 ? data : []) : rendered;
    if (items.length) {
      out.items = items;
    }
  }
  const text = parts
    .filter(part => /title|description|error/.test(part.slot))
    .map(part => (entry.secret && /error/.test(part.slot) ? '[redacted]' : textOf(part.el)))
    .filter(Boolean);
  if (text.length) {
    out.text = text;
  }
  const confirm = confirmOf(parts.filter(part => !part.key).map(part => part.el));
  if (confirm) {
    out.confirm = confirm;
  }
  // An open popup's buttons, and a toolbar's, which are on the page whenever it is.
  // Ours: a toolbar's controls are its `item` parts, so it's named by its kind.
  const buttons =
    state.open === true || entry.component === 'toolbar' ? buttonsOf(parts).map(textOrName) : [];
  if (buttons.length) {
    out.buttons = buttons;
  }
  const triggers = state.open === true ? [] : triggersOf(parts);
  if (triggers.length) {
    out.buttons = triggers.map(textOrName);
  }
  if (isComponentDisabled(state, parts)) {
    out.disabled = true;
  } else {
    out.actions = actionsOf(entry);
    // A popup that isn't a list, like a menu or a dialog, opens itself to press one of its buttons.
    const presses = opens && typeof api.setValue !== 'function';
    if (buttons.length || presses || (!out.actions.length && ownButton(parts))) {
      out.actions.push('press');
    }
  }
  return out;
}

/**
 * The page's components for an AI agent, as methods that are also its
 * tools: `snapshot` lists what's there with its state and `query` finds
 * components and list items, like a select's. Agents never see what's inside
 * `data-agent-hidden`, and values inside `data-agent-secret` read
 * `"[redacted]"`. Create it before the page renders: it hears components as
 * they're made.
 *
 * @example
 * const agent = createAgent()
 * agent.snapshot() // [{ ref: "c1", component: "checkbox", label: "Send a weekly digest", checked: false, actions: ["setChecked"] }]
 * await agent.query({ text: "digest" })
 * @stable
 */
function createAgent(
  options: {
    /**
     * Whether a step may run, given its component. Return false, or a promise
     * of false, to refuse it. `signal` aborts when the step stops waiting, so
     * a confirm the app shows can close.
     */
    allow?: Allow;
    /** How long a step waits for `allow` before it fails, in milliseconds. 5 minutes by default. */
    timeout?: number;
    /** Whether the agent's changes are announced to screen readers. */
    announce?: boolean;
  } = {},
) {
  // Ours: `allow`, `timeout` (Task 12) and `announce` (Task 16) are read by `act`, which lands later.
  install();
  const scan = () => {
    const found: {
      entry: Entry;
      instance: PrimitiveInstance;
      parts: Bound[];
    }[] = [];
    // A copy, since `remember` can move an entry to the ref it had.
    for (const entry of [...entries.values()]) {
      const instance = entry.instance.deref();
      if (!instance) {
        retire(entry);
        continue;
      }
      const parts = bound(instance);
      if (parts.length) {
        remember(entry, parts);
      }
      // Some show only now and then, like a field while it has errors: its control carries its label.
      // One whose every element is hidden, like a field in a closed dialog, isn't on the page yet.
      if (
        parts.length &&
        !entry.offLimits &&
        (entry.agent?.shown?.(instance.store.get()) ?? true) &&
        parts.some(part => isShown(part.el))
      ) {
        found.push({ entry, instance, parts });
      }
    }
    return found;
  };
  // The components on the page for `act` and `query`, read once until the
  // code next waits or the agent calls something: names and rows walk the
  // page, and one step reads it several times. After a wait, like for frames
  // or a person's answer, the page may have changed, so it's read again.
  let scanned: ReturnType<typeof scan> | undefined;
  const live = () => {
    if (!scanned) {
      scanned = scan();
      queueMicrotask(() => {
        scanned = undefined;
      });
    }
    return scanned;
  };
  // A component by its ref, or by its label or row text when that names one, like "Visibility" or "Jane Doe".
  // Text matches whole words regardless of case and accents, so "name" finds "Display name" but not
  // "Username", and "region" finds "Région". Labels and rows are page text, which people other than the
  // user can write, like a display name, so a label that matches exactly doesn't beat another component
  // whose label or row holds the same words: the step is refused with both refs.
  const find = (ref: string, action?: string) => {
    // `live` first: a component that just came back takes its old ref there.
    const shown = live();
    const byRef = shown.find(({ entry }) => entry.ref === ref);
    if (byRef) {
      return byRef;
    }
    const needle = fold(ref);
    const words = wordsOf(ref);
    const tiers = [
      shown.filter(
        ({ entry }) =>
          (entry.label && fold(entry.label) === needle) ||
          (words.trim() && wordsOf(`${entry.label ?? ''} ${entry.row ?? ''}`).includes(words)),
      ),
      // Then by an item it offers, like the accordion with an Email section.
      shown.filter(({ entry, instance, parts }) =>
        describe(entry, instance, parts).items?.some(item => fold(item.label) === needle),
      ),
      // Then by its kind, when the page has one, like "slider", or "dialog" for an alert dialog.
      shown.filter(({ entry }) => {
        const kind = fold(entry.component);
        return kind === needle || kind.endsWith(`-${needle}`);
      }),
    ];
    for (const near of tiers) {
      if (near.length === 1) {
        return near[0] as (typeof near)[number];
      }
      // Of the ones that share a field, like a Textarea and its Trigger Menu, the one that takes the action.
      const able = action ? near.filter(({ entry }) => can(entry, action)) : [];
      const meant = able.length ? able : near;
      if (meant.length === 1) {
        return meant[0] as (typeof meant)[number];
      }
      // An open popup is what the agent means while it's open, like the dialog a row's menu just opened.
      const open = meant.filter(
        ({ instance }) => (instance.store.get() as { open?: boolean }).open === true,
      );
      if (open.length === 1) {
        return open[0] as (typeof open)[number];
      }
      if (near.length > 1) {
        throw new Error(
          `"${ref}" names ${near.length} components: ${near.map(({ entry }) => described(entry)).join(', ')}. Use a ref.`,
        );
      }
    }
    // A component inside `data-agent-hidden` is named as off-limits, so the
    // agent stops looking, and nothing more about it.
    const offLimits = [...entries.values()].some(
      entry =>
        entry.offLimits &&
        (fold(entry.label ?? '') === needle ||
          (words.trim() && wordsOf(`${entry.label ?? ''} ${entry.row ?? ''}`).includes(words))),
    );
    if (offLimits) {
      throw new Error(`"${ref}" isn't available to agents here. Ask the person.`);
    }
    const labels = shown.map(({ entry }) => entry.label).filter(Boolean);
    // What it might be behind, like a closed accordion section or another tab, which a step can open first.
    const closed = shown.flatMap(({ entry, instance, parts }) => {
      const { items } = describe(entry, instance, parts);
      const value = (instance.store.get() as { value?: unknown }).value;
      const open = Array.isArray(value) ? value : [value];
      const shut = items?.filter(item => !open.includes(item.value)).map(item => item.label) ?? [];
      return shut.length && entry.agent?.reveals
        ? [`${entry.label ?? entry.component} (${entry.ref}): ${shut.join(', ')}`]
        : [];
    });
    throw new Error(
      `No component "${ref}" on the page. Its labels: ${[...new Set(labels)].slice(0, 30).join(', ') || 'none'}.${closed.length ? ` It may be behind one of these, which a step can open first: ${closed.join('; ')}.` : ''}`,
    );
  };

  // A list's items: from its data or from the page. Ours: opening a list to read
  // them, for a step `allow` lets, lands with `act` (Task 12).
  function listItems(entry: Entry, instance: PrimitiveInstance) {
    return dataOf(entry, instance) ?? renderedItems(bound(instance));
  }

  // Components that match, then how many more there were, when there were.
  const capped = (found: AgentComponent[]) =>
    found.length > limit ? [...found.slice(0, limit), moreOf(found.length - limit)] : found;

  // A list's items that match text, by label or value, the way find in page matches.
  const matching = (items: { value: string; label: string }[], text?: string) => {
    const needle = text && fold(text);
    return needle
      ? items.filter(item => fold(item.label).includes(needle) || fold(item.value).includes(needle))
      : items;
  };

  // A component with only its items that match, 50 at most, and how many more there were.
  const withItems = (component: AgentComponent, items: { value: string; label: string }[]) => ({
    ...component,
    items: items.slice(0, 50),
    ...(items.length > 50 && { more: items.length - 50 }),
  });

  async function query({ text, within, kind }: { text?: string; within?: string; kind?: string }) {
    if (!text && !within && !kind) {
      return {
        error: 'query takes text, within or kind. snapshot lists everything.',
      };
    }
    // One list's items, even while it's closed when its data has them, like
    // today's region options. A query changes nothing, so a list whose items
    // show only while it's open says how a step reaches them instead.
    if (within) {
      try {
        const { entry, instance, parts } = find(within);
        const items = listItems(entry, instance);
        const component: AgentComponent = withItems(
          describe(entry, instance, parts),
          matching(items, text),
        );
        const api = instance.api as { setOpen?: unknown; setValue?: unknown };
        const closed = !items.length && !(instance.store.get() as { open?: boolean }).open;
        if (closed && typeof api.setOpen === 'function' && typeof api.setValue === 'function') {
          component.note = `Its items show while it's open. act's setValue takes an item's label and opens ${entry.ref} to find it.`;
        }
        return [component];
      } catch (missing) {
        return { error: messageOf(missing) };
      }
    }
    const words = text ? wordsOf(text) : undefined;
    const ofKind = (component: AgentComponent) =>
      !kind || component.component === kind || component.component.endsWith(`-${kind}`);
    const named = (component: AgentComponent) =>
      !words ||
      (!!words.trim() &&
        wordsOf(`${component.label ?? ''} ${component.row ?? ''}`).includes(words));
    const found: AgentComponent[] = [];
    for (const { entry, instance, parts } of live()) {
      const component = describe(entry, instance, parts);
      if (!ofKind(component)) {
        continue;
      }
      if (named(component)) {
        found.push(component);
      } else if (text) {
        // A list whose items match, from its data or the page, without opening it.
        const items = matching(dataOf(entry, instance) ?? renderedItems(parts), text);
        if (items.length) {
          found.push(withItems(component, items));
        }
      }
    }
    for (const component of offPage.values()) {
      if (ofKind(component) && named(component)) {
        found.push(component);
      }
    }
    return capped(found);
  }

  // One `act` or `query` at a time, in the order they were called. While a
  // step waits on `allow`, like a confirm the person must answer, another
  // call can't run, so an agent can't press that confirm itself.
  let queue: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(run: () => Promise<T>) => {
    const next = queue.then(run);
    queue = next.catch(() => undefined);
    return next;
  };

  return {
    /**
     * Every component on the page, as an agent sees it, then the ones that
     * left it with `offPage: true` and the state they had, like a closed
     * tab's fields. A long page stops after 100, open popups kept since
     * they're in front of the person, and ends with `{ ref: "more",
     * component: "more", more, use: "query" }`, how many were left out.
     */
    snapshot: (): AgentComponent[] => {
      const shown = scan().map(({ entry, instance, parts }) => describe(entry, instance, parts));
      const all = [...shown, ...offPage.values()];
      if (all.length <= limit) {
        return all;
      }
      const open = new Set(shown.filter(component => component.open === true));
      const rest = all.filter(component => !open.has(component)).slice(0, limit - open.size);
      const kept = new Set([...open, ...rest]);
      return [...all.filter(component => kept.has(component)), moreOf(all.length - kept.size)];
    },
    /**
     * Finds components without listing the page. `text` matches a
     * component's label or row text by whole words, and a list's items, which
     * come back under it; `within` names one list and returns its items,
     * matching `text`, 50 at most, read from its data or the page, with a
     * `note` when they show only while it's open, since a query never opens
     * anything; `kind` keeps one kind, like `"select"`.
     */
    query: (input: { text?: string; within?: string; kind?: string }): Promise<unknown> =>
      inTurn(() => query(input ?? {})),
    /**
     * Calls `listener` with every change to a component, from a person or an
     * agent, with its ref, label, reason, source and value before, until the
     * returned function runs. The same as `observe`: a change an interaction
     * commits, like a slider's drag, comes once, when it commits.
     */
    subscribe: (listener: (change: ObservedChange) => void): (() => void) =>
      listen(change => {
        if (!entries.get(change.ref)?.offLimits) {
          listener(change);
        }
      }),
  };
}

/**
 * What `createAgent` returns.
 * @experimental
 */
type Agent = ReturnType<typeof createAgent>;

export { type Agent, type AgentAction, type AgentComponent, type Allow, createAgent };
