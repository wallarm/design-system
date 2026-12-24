// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// The registry the agent bridge and `observe` share: every component on the
// page with a ref that stays stable while it's there, its accessible name and
// row text read from its elements, and every change that goes through, settled
// or step by step, once either entry installs it on the kernel's `watchers`.
// Ours: the registry's state is one realm record (R253), so a second copy of
// behaviors on the page, whose `install()` finds `watchers.add` already set,
// reads and writes the same maps.

import { fieldOf } from '../behaviors/fields-and-forms/fieldRoot';
import { labelElements } from '../kernel/accessibleName';
import { commitFrom } from '../kernel/dispatch';
import { isRecord, prop, shared, viewOf } from '../kernel/narrow';
import type { AgentSurface, ChangeSource, PropSpec } from '../kernel/types';
import {
  cancels,
  type Part,
  type WatchedDefinition,
  type WatchedInstance,
  watchEarlier,
  watchers,
} from '../kernel/watchers';
import type { AgentComponent } from './agent';
import { checkMarks, isOffLimits, isSecret, nameOf, textOf, unread } from './marks';

/**
 * A change a person or an agent made to a component, as `observe` and `agent.subscribe` report it.
 * @stable
 */
type ObservedChange = {
  /** The component's ref, the same as in the agent's `snapshot`, like `"c4"`. */
  ref: string;
  /** The component, like `"select"`. */
  component: string;
  /** The instance's id. */
  id: string;
  /** Its accessible name, from its label or its element. */
  label?: string;
  /** Other text on its row, like the name beside a member's menu. */
  row?: string;
  /** What changed, like `"value"` or `"open"`. */
  key: string;
  /** The new value. `"[redacted]"` for a password, card or one-time-code field, or one inside `data-agent-secret`. */
  value: unknown;
  /**
   * The value before the change, redacted the same way, so a log can undo it.
   * For a change a commit settles, like a slider's drag, the value before the
   * interaction began.
   */
  previous: unknown;
  /** Why it changed, like `"item-press"` or `"escape-key"`. A settled change has its commit's. */
  reason: string;
  /** Who changed it: `"mouse"`, `"touch"`, `"pen"`, `"keyboard"`, `"virtual"`, `"programmatic"` or `"agent"`. */
  source: ChangeSource;
};

type AnyInstance = WatchedInstance;

type Entry = {
  ref: string;
  // The instance's id, which the kernel's changes carry.
  id: string;
  // What named it on screen when last seen, `component|label|row`, so a component that comes back keeps its ref.
  key?: string;
  label?: string;
  row?: string;
  // The labelled regions around it, outermost first, like a tab's panel and an accordion's section in it.
  sections?: string[];
  // Whether an agent has had it on the page. One hidden all along, like a
  // field in a dialog nobody opened, isn't kept once it leaves.
  shown?: boolean;
  // A password, card or one-time code, or a field inside `data-agent-secret`,
  // whose value is redacted and isn't kept once it leaves the page.
  secret?: boolean;
  // Inside `data-agent-hidden`, or a hidden input: the agent never sees it, and it
  // isn't kept once it leaves the page. The app's own `observe` still hears it.
  offLimits?: boolean;
  component: string;
  // What its primitive's `agent` key declares.
  agent: AgentSurface<unknown, unknown> | undefined;
  // Its primitive's options by kind, which an agent's arguments are checked against.
  options: Readonly<Record<string, PropSpec>> | undefined;
  controlled: readonly string[] | undefined;
  // The keys an interaction changes in steps and then commits, like a slider's `value`.
  commits: readonly string[] | undefined;
  // Each of those keys' value before the steps not yet committed, by key.
  started: Map<string, unknown>;
  // Its place among the components on the page when an agent last listed them.
  listed?: number;
  // Weak, so an instance a framework made and never mounted, like a render
  // React discarded, can still be collected.
  instance: WeakRef<AnyInstance>;
};
type Bound = Part & { el: HTMLElement };
type Listener = (change: ObservedChange, parts: Bound[]) => void;

// One record per realm (R253). Its shape is a protocol between package copies: change it only
// with a new key. Version 1:
// - `entries`: every component on the page by ref; `byId`: the same entries by instance id, for
//   the changes the kernel reports.
// - `retired`: refs of components that left, by key, for the same components when they come
//   back, like a tab's fields. Components that leave together, with none made between them, like
//   a tab's twins with the same label, queue in the order they left, so they take back their own
//   refs; a later departure replaces an earlier one. `at` is the instance count when they left.
//   The most recent `retiredLimit` keys, for a page that swaps many components in and out.
// - `offPage`: what those components showed when they left, so an agent can check a closed tab
//   without opening it.
// - `partsOf`: each instance's parts; `count`: the refs handed out so far.
// - `listeners`: every listener, and whether it hears each step (`live`) rather than settled changes.
type Realm = {
  entries: Map<string, Entry>;
  byId: Map<string, Entry>;
  retired: Map<string, { at: number; refs: string[] }>;
  offPage: Map<string, AgentComponent>;
  partsOf: WeakMap<AnyInstance, ReadonlyMap<string, Part>>;
  count: number;
  listeners: Map<Listener, boolean>;
};
const realm = shared(
  'wds.agent.registry@1',
  (value): value is Realm =>
    isRecord(value) &&
    value.entries instanceof Map &&
    value.byId instanceof Map &&
    value.retired instanceof Map &&
    value.offPage instanceof Map &&
    value.partsOf instanceof WeakMap &&
    typeof value.count === 'number' &&
    value.listeners instanceof Map,
  (): Realm => ({
    entries: new Map(),
    byId: new Map(),
    retired: new Map(),
    offPage: new Map(),
    partsOf: new WeakMap(),
    count: 0,
    listeners: new Map(),
  }),
);
const { entries, byId, retired, offPage, partsOf, listeners } = realm;

// `cancel` and `canceled` ride along on a cancelable change's details; a commit drops them.
type Details = { reason: string; source: ChangeSource; cancel?: unknown; canceled?: unknown };

// What an agent's step changed on a key its component commits, like a
// slider's value, with no commit since, and the value before the step.
// Ours: a realm record of its own (R290), keyed by the realm's shared entry (as
// upstream), not its ref, which a component that comes back can trade, so an
// agent from a second copy of behaviors commits what the first copy's watchers heard.
type Uncommitted = Map<string, { details: Details; from: unknown }>;
const uncommitted = shared(
  'wds.agent.uncommitted@1',
  (value): value is Map<Entry, Uncommitted> => value instanceof Map,
  () => new Map<Entry, Uncommitted>(),
);
const retiredLimit = 500;
// Where each component that left was on the page, from `listed`. Ours: module-local, not in the
// realm record (R253): what another copy's registry retires sorts by its ref.
const leftFrom = new WeakMap<AgentComponent, number>();
// The regions each of those was in, for telling look-alikes apart. Ours: module-local beside
// `leftFrom`, not in the realm record (R253).
const placeOf = new WeakMap<AgentComponent, string[]>();
// The key of each component whose change the app canceled in the agent's step.
const canceled = new Map<string, string>();
// Ours: heard through `wds.cancels@1` (R289), and by every copy's registry, so this copy's agent
// hears a cancel in a component another copy made. A source an older kernel leaves out is not an
// agent's.
const heardCancel = (id: string, key: string, source?: ChangeSource) => {
  if (source === 'agent') {
    canceled.set(id, key);
  }
};

function watch(
  instance: AnyInstance,
  parts: ReadonlyMap<string, Part>,
  { controlled, commits, agent, schema }: WatchedDefinition,
) {
  const entry: Entry = {
    ref: `c${++realm.count}`,
    id: instance.id,
    component: instance.name,
    agent,
    options: schema,
    controlled,
    commits,
    started: new Map(),
    instance: new WeakRef(instance),
    secret: agent?.secret,
  };
  entries.set(entry.ref, entry);
  byId.set(entry.id, entry);
  partsOf.set(instance, parts);
  return () => retire(entry);
}

function retire(entry: Entry) {
  if (entries.get(entry.ref) !== entry) {
    return;
  }
  entries.delete(entry.ref);
  if (byId.get(entry.id) === entry) {
    byId.delete(entry.id);
  }
  // Ours: one no agent had on the page still takes its ref back, which `observe` reports, as it
  // did before UI SDK cede51f3; only `keepOffPage` leaves it out of what an agent reads.
  if (!entry.key || entry.secret || entry.offLimits) {
    return;
  }
  const queued = retired.get(entry.key);
  if (queued?.at === realm.count) {
    queued.refs.push(entry.ref);
  } else {
    // Deleted first, so the key moves to the newest end.
    retired.delete(entry.key);
    retired.set(entry.key, { at: realm.count, refs: [entry.ref] });
    if (retired.size > retiredLimit) {
      const [oldest] = retired.keys();
      if (oldest !== undefined) retired.delete(oldest);
    }
  }
  keepOffPage(entry);
}

// Lists a component that left the page with the state it had. Ours: no web popup keeps its
// components in the page (D6), so only `retire` calls it.
function keepOffPage(entry: Entry, seen = entry.instance.deref()?.store.get()) {
  if (!entry.key || !entry.shown || entry.secret || entry.offLimits || offPage.has(entry.ref)) {
    return;
  }
  // Values and checks are worth keeping. A closed menu's `open: false` isn't.
  const state = isRecord(seen) ? seen : undefined;
  const keys = stateKeys(entry, state ?? {}).filter(key => key !== 'open');
  if (!state || !keys.length) {
    return;
  }
  const last: AgentComponent = {
    ref: entry.ref,
    component: entry.component,
    offPage: true,
    actions: [],
  };
  if (entry.label) {
    last.label = entry.label;
  }
  if (entry.row) {
    last.row = entry.row;
  }
  for (const key of keys) {
    if (key === 'value' || state[key] !== '') {
      last[key] = state[key] ?? null;
    }
  }
  if (entry.sections) {
    placeOf.set(last, entry.sections);
  }
  if (entry.listed !== undefined) {
    leftFrom.set(last, entry.listed);
  }
  offPage.delete(entry.ref);
  offPage.set(entry.ref, last);
  // The most recent 50, for a page that swaps many components in and out.
  if (offPage.size > 50) {
    const [oldest] = offPage.keys();
    if (oldest !== undefined) offPage.delete(oldest);
  }
}

// Fields a browser tool stops seeing when they close, so the bridge doesn't keep them either.
const secret = /\b(password|current-password|new-password|one-time-code|cc-[a-z-]+)\b/i;

const secretControl = (el: Element): boolean =>
  secret.test(`${el.getAttribute('type')} ${el.getAttribute('autocomplete')}`);

// Ours: only a form control's `type` and `autocomplete` mean a secret, so a change reads them on
// its controls, not on each of a long list's items.
const isControl = (el: Element) => /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);

// A field's error text describes its control, so a secret control keeps it
// secret too, even where the control isn't one of the field's parts, like a
// plain input a field finds or a password input whose text shows.
function holdsSecret(field: Entry, parts: Bound[]): boolean {
  const root = parts.find(part => part.slot === 'root')?.el;
  const own = (el: Element) => fieldOf(el) === root;
  if (!root) {
    return false;
  }
  if (
    Array.from(root.querySelectorAll('input, textarea, select')).some(
      el => own(el) && (secretControl(el) || isSecret([el])),
    )
  ) {
    return true;
  }
  for (const other of entries.values()) {
    const instance = other !== field && other.secret && other.instance.deref();
    const parts = instance ? partsOf.get(instance)?.values() : undefined;
    for (const { el } of parts ?? []) {
      if (el && root.contains(el) && own(el)) {
        return true;
      }
    }
  }
  return false;
}

const stateKeys = (entry: Entry, state: Record<string, unknown>): readonly string[] =>
  entry.controlled ?? ['open', 'value', 'checked'].filter(key => key in state);

// The api method that sets a state key, like `setOpen` for `open`.
const setterOf = (key: string): string => `set${key.charAt(0).toUpperCase()}${key.slice(1)}`;

// Keeps the component's key current, and the first time it's seen gives it
// the ref it had before it left the page, when one with its key did.
function remember(entry: Entry, parts: Bound[]): void {
  const first = !entry.key;
  const elements = parts.map(part => part.el);
  checkMarks(elements);
  // A name given through one keyed part, like a resizable's handle, can't be
  // read while every part is hidden, as in a closed tab: the last one stays.
  const hidden = parts.every(part => part.el.closest('[hidden]'));
  entry.label =
    componentLabel(parts, editorFieldOf(entry.component, entry.instance.deref())) ??
    (hidden ? entry.label : undefined);
  entry.row = rowOf(parts);
  entry.secret ||=
    isSecret(elements) ||
    parts.some(({ el }) => isControl(el) && secretControl(el)) ||
    (entry.component === 'field' && holdsSecret(entry, parts));
  // A region can turn off-limits and back, like a panel an app locks while it's busy.
  // A hidden input holds what the page keeps from people, like a token.
  entry.offLimits =
    isOffLimits(elements) ||
    elements.every(el => el instanceof viewOf(el).HTMLInputElement && el.type === 'hidden');
  entry.sections = sectionsOf(parts);
  // A fresh one can't be named yet, so it claims a ref once it shows.
  if (first && hidden && entry.label === undefined) {
    return;
  }
  entry.key = `${entry.component}|${entry.label}|${entry.row}|${entry.sections.join('>')}`;
  if (!first) {
    return;
  }
  const queue = retired.get(entry.key)?.refs;
  const ref = queue?.shift();
  if (!queue || !ref) {
    return;
  }
  if (!queue.length) {
    retired.delete(entry.key);
  }
  offPage.delete(ref);
  entries.delete(entry.ref);
  entry.ref = ref;
  entries.set(ref, entry);
}

function bound(instance: AnyInstance): Bound[] {
  return [...(partsOf.get(instance)?.values() ?? [])].filter(part => part.el?.isConnected);
}

// The parts every step on a component touches: the ones with no key, and
// one alone in its slot with a key of its own that no value gave it, like
// the id the web adapter gives a collapsible's trigger.
function ownParts<Each extends Pick<Bound, 'key' | 'slot' | 'props'>>(parts: Each[]): Each[] {
  return parts.filter(
    part =>
      !part.key ||
      (part.props?.value == null &&
        parts.every(
          other => other === part || (other.slot !== part.slot && other.key !== part.key),
        )),
  );
}

// A trigger menu's editor isn't one of its parts, so it names the menu as a field would (54187a73).
// Ours: only the trigger menu, whose `internal.editor` is read (no web field control here).
function editorFieldOf(component: string, instance: AnyInstance | undefined): Element | undefined {
  if (component !== 'trigger-menu') {
    return undefined;
  }
  const editor = prop(prop(instance?.api, 'internal'), 'editor');
  const field = typeof editor === 'function' ? prop(editor(), 'element') : undefined;
  // Its frame is its parts' frame.
  const [part] = instance?.parts.values() ?? [];
  return field instanceof viewOf(part?.el).Element &&
    field.matches('input, textarea') &&
    !isOffLimits([field])
    ? field
    : undefined;
}

// Ours: the slots are ours (bridge.md §2): a field's `label`, tabs' and accordion items' `trigger`.
function componentLabel(all: Bound[], editorField?: Element): string | undefined {
  // Ours: a keyless part inside a keyed one is that item's, like an accordion item's heading
  // (keyless parts of one slot share one registry entry), so it never names the component.
  const parts = all.filter(
    part =>
      part.key || !all.some(item => item.key && item.el !== part.el && item.el.contains(part.el)),
  );
  const keyless = (slot: string) => parts.find(part => part.slot === slot && !part.key)?.el;
  // Not when the slot has many keys: an accordion's first trigger names its
  // item, not the accordion. A dialog's one trigger does name it, and so does
  // a label the web adapter keys by its element.
  const first = (slot: string) => {
    const found = parts.filter(part => part.slot === slot);
    return new Set(found.map(part => part.key)).size === 1
      ? found[0]?.el
      : found.find(part => !part.key)?.el;
  };
  const text = (el: Element | undefined) => (el && textOf(el).slice(0, 80)) || undefined;
  const label = text(first('label'));
  if (label) {
    return label;
  }
  // A group's own element names it before its items do.
  const group = keyless('group') ?? keyless('root');
  const name = group && nameOf(group);
  if (name) {
    return name;
  }
  // Then its field's name, like a date picker's input labelled "Due date",
  // before a heading that changes with what it shows, like "November 2026",
  // and a step button before it. Not a search field in its popup, which comes and goes.
  const input =
    parts.find(
      part =>
        part.slot === 'input' || (part.slot === 'control' && part.el.matches('input, textarea')),
    )?.el ?? editorField;
  const popup = parts.find(part => part.slot === 'content')?.el;
  const field = input && !popup?.contains(input) && nameOf(input);
  if (field) {
    return field;
  }
  // Then what names it on screen: a title, a heading, a trigger or the button it is.
  const root = keyless('root');
  const button =
    root && (root.tagName === 'BUTTON' || root.getAttribute('role') === 'button')
      ? root
      : undefined;
  const named = (el: Element | undefined) => (el && nameOf(el)) || text(el);
  // Ours: a tab is a keyed `trigger` with no item of its key, and one tab names its tab, not its
  // tabs, which the parts' own names below reach first (6776fc26's single tab).
  const trigger = first('trigger');
  const tab = parts.some(
    part =>
      part.el === trigger &&
      part.key &&
      !parts.some(other => other.key === part.key && other.slot === 'item'),
  );
  const shown =
    named(first('title')) ??
    named(first('heading')) ??
    (tab ? undefined : named(trigger)) ??
    named(button);
  if (shown) {
    return shown;
  }
  // Then any part's own name, keyless first, so an accordion isn't named by
  // its first item, but a slider is by its one thumb.
  const keys = new Set(parts.map(part => part.key).filter(Boolean));
  const keyed = keys.size === 1 ? parts.filter(part => part.key) : [];
  for (const part of [...parts.filter(part => !part.key), ...keyed]) {
    // A part inside the popup, like a dialog's Close, has a name of its own.
    if (popup !== part.el && popup?.contains(part.el)) {
      continue;
    }
    const name = nameOf(part.el);
    if (name) {
      return name;
    }
  }
}

// A table's header row holds column titles, not a record.
const headerRow = (row: Element) =>
  !!row.closest('thead') ||
  (row.children.length > 0 &&
    [...row.children].every(
      cell => cell.localName === 'th' || cell.getAttribute('role') === 'columnheader',
    ));

const regions = '[role=tabpanel], [role=region], [role=group], fieldset, section';

// The names of the labelled regions a component is in, so two with one
// label, like a switch under Email and under Slack, are told apart.
function sectionsOf(parts: Bound[]): string[] {
  const own = new Set<Element>(parts.map(part => part.el));
  const names: string[] = [];
  let region = (
    parts.find(part => part.slot === 'trigger' || part.slot === 'root') ?? parts[0]
  )?.el.parentElement?.closest(regions);
  while (region) {
    const name = !own.has(region) && nameOf(region).slice(0, 80);
    if (name) {
      names.unshift(name);
    }
    region = region.parentElement?.closest(regions);
  }
  return names;
}

// The row a component is on, when it's on one that isn't a header's or its own.
function rowElementOf(parts: Bound[]): Element | undefined {
  const around = (part: Bound | undefined) =>
    part?.el?.closest('li, tr, [role=row], [role=listitem]');
  const triggers = parts.filter(part => part.slot === 'trigger');
  // A popup the rows share, like one delete dialog, is on the row it opened
  // from, and on none while closed, so a step naming a row never reaches it.
  let row = around(parts.find(part => part.slot === 'trigger' || part.slot === 'root') ?? parts[0]);
  if (new Set(triggers.map(part => part.key)).size > 1) {
    const open = triggers.filter(part => part.el.hasAttribute('data-open'));
    const candidates = open.length ? open : triggers;
    // Ours: they all share one row or there is none, so the first one's row decides and the rest
    // only confirm it; triggers on no row (tabs, an accordion) read one, not every one.
    const first = around(candidates[0]);
    row =
      first && candidates.every(part => first.contains(part.el) && around(part) === first)
        ? first
        : undefined;
  }
  if (!row || headerRow(row) || parts.some(part => part.el.contains(row))) {
    return;
  }
  return row;
}

// Text in the component's row that isn't the component's own, its parts' or
// its label's, like the name beside a member's menu, so an agent knows which
// row it is.
function rowOf(parts: Bound[]): string | undefined {
  const row = rowElementOf(parts);
  if (!row) {
    return;
  }
  const own = parts.flatMap(({ el }) => [el, ...labelElements(el)]);
  const words: string[] = [];
  let length = -1;
  const walker = row.ownerDocument.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  // A row holding many components is walked once for each, so the walk stops
  // once it has all the text that's kept.
  for (let node = walker.nextNode(); node && length < 200; node = walker.nextNode()) {
    const text = node;
    if (
      !own.some(el => el.contains(text)) &&
      !(text.parentElement && isOffLimits([text.parentElement])) &&
      // Ours: nor text a `data-agent-secret` inside the row marks, which upstream reads.
      !row.contains(text.parentElement?.closest('[data-agent-secret]') ?? null) &&
      !text.parentElement?.closest(unread) &&
      text.textContent?.trim()
    ) {
      const kept = text.textContent.trim();
      words.push(kept);
      length += kept.length + 1;
    }
  }
  return words.join(' ').slice(0, 200) || undefined;
}

// The keys of a secret component that say how it shows, like a password as text
// or a list open, not what it holds, so they're never redacted.
const shows = ['open', 'visible'];

// Ours: what a step changed on a key its component commits, kept until `commitStep`. Upstream keeps
// an agent's in `report`; a person's undo is a step too, whose source isn't the agent's (R282).
function keepForCommit(entry: Entry, key: string, details: Details, previous: unknown) {
  if (entry.commits?.includes(key)) {
    const changed: Uncommitted = uncommitted.get(entry) ?? new Map();
    const from = changed.has(key) ? changed.get(key)?.from : previous;
    uncommitted.set(entry, changed.set(key, { details, from }));
  }
}

// A change the kernel reports. Live listeners hear every step. Settled ones
// hear a person's steps on a key the component commits at its commit instead.
// A change no person made, like a value set from code or by an agent, has no
// interaction to commit it, so they hear it now.
function report(id: string, key: string, value: unknown, details: Details, previous: unknown) {
  const entry = byId.get(id);
  if (!entry) {
    return;
  }
  const { source } = details;
  if (source === 'agent') {
    keepForCommit(entry, key, details, previous);
  }
  if (!listeners.size) {
    return;
  }
  // A controller call never commits, whatever source it reports.
  const held =
    !!entry.commits?.includes(key) &&
    source !== 'programmatic' &&
    details.reason !== 'imperative' &&
    source !== 'agent';
  // A person's first step keeps the value before it. A change no person made
  // between steps is reported now, so the commit starts after it.
  if (entry.started.has(key) !== held) {
    entry.started.set(key, held ? previous : value);
  }
  send(entry, key, value, details, previous, held || undefined);
}

// A commit the kernel reports: one settled change for the steps before it,
// from the value before the first. A commit with no steps held, like one a
// call from code makes, was reported as it changed.
function settle(id: string, key: string, value: unknown, details: Details) {
  const entry = byId.get(id);
  if (entry) {
    uncommitted.get(entry)?.delete(key);
  }
  if (!listeners.size || !entry?.started.has(key)) {
    return;
  }
  send(entry, key, value, details, entry.started.get(key), false);
  entry.started.delete(key);
}

// Same value, or arrays of the same length holding the same items.
const sameValue = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) ||
  (Array.isArray(a) &&
    Array.isArray(b) &&
    a.length === b.length &&
    a.every((item, index) => Object.is(item, b[index])));

// An agent's step is a whole interaction with its component, like a drag that
// ended, so a key it changed there commits as the step ends, unless the value
// is what it was. What a callback changes on another component is code's change.
// Ours: a component that commits itself (`agent.commitsItself`, an OTP input
// once its last cell fills) gets no commit of the step's.
function commitStep(step?: { entry: Entry; secret: boolean }): void {
  const changed = step && uncommitted.get(step.entry);
  uncommitted.clear();
  const instance = step?.entry.instance.deref();
  // An instance from an older copy of behaviors has no `options()` to commit through.
  if (!changed || typeof instance?.options !== 'function' || step.entry.agent?.commitsItself) {
    return;
  }
  const { entry, secret } = step;
  const state = instance.store.get();
  const ctx = { id: entry.id, name: entry.component, options: instance.options };
  let failed: { error: unknown } | undefined;
  for (const [key, { details, from }] of changed) {
    const { cancel: _cancel, canceled: _canceled, source, ...given } = details;
    if (sameValue(prop(state, key), from)) {
      continue;
    }
    try {
      commitFrom(ctx, () => source)(key, prop(state, key), given);
    } catch (error) {
      // What a private field's handler throws can repeat its value.
      failed ??= {
        error:
          secret || entry.secret
            ? new Error(
                `The commit of ${entry.label ?? entry.component} (${entry.ref}) failed: [redacted]`,
              )
            : error,
      };
    }
  }
  if (failed) {
    throw failed.error;
  }
}

// A change as a record for the listeners it's for, named the way the agent's
// snapshot names the component: live ones for `live` true, settled ones for
// false, and every one when it's undefined.
function send(
  entry: Entry,
  key: string,
  value: unknown,
  details: Details,
  previous: unknown,
  live?: boolean,
) {
  const instance = entry.instance.deref();
  if (!instance) {
    return;
  }
  const parts = bound(instance);
  if (parts.length) {
    remember(entry, parts);
  }
  // Ours: how a secret component shows, like a list open, isn't what it holds (as the agent's `redact`).
  const hidden = entry.secret && !shows.includes(key);
  const change: ObservedChange = {
    ref: entry.ref,
    component: entry.component,
    id: entry.id,
    key,
    value: hidden ? '[redacted]' : value,
    previous: hidden ? '[redacted]' : previous,
    reason: details.reason,
    source: details.source,
  };
  if (entry.label) {
    change.label = entry.label;
  }
  if (entry.row) {
    change.row = entry.row;
  }
  for (const [listener, hearsSteps] of listeners) {
    if ((live ?? hearsSteps) === hearsSteps) listener(change, parts);
  }
}

/** Starts hearing components as they're made. The agent and `observe` both call it. */
function install(): void {
  // A server renders each page once and never binds, so nothing would ever
  // leave the registry: every request's components would stay in memory.
  if (typeof document === 'undefined') {
    return;
  }
  cancels.add(heardCancel);
  if (watchers.add) {
    return;
  }
  watchers.add = watch;
  watchers.change = report;
  watchers.commit = settle;
  watchEarlier();
}

/**
 * Calls `listener` with every settled change, or with every step when `live`
 * is true, until the returned function runs.
 */
function listen(listener: Listener, live = false): () => void {
  install();
  listeners.set(listener, live);
  return () => {
    listeners.delete(listener);
  };
}

/** The bound elements of the component a ref names, in the order they bound. */
function elementsOf(ref: string): HTMLElement[] {
  const instance = entries.get(ref)?.instance.deref();
  return instance ? bound(instance).map(part => part.el) : [];
}

export {
  type Bound,
  bound,
  canceled,
  commitStep,
  componentLabel,
  type Entry,
  editorFieldOf,
  elementsOf,
  entries,
  install,
  keepForCommit,
  keepOffPage,
  leftFrom,
  listen,
  type ObservedChange,
  offPage,
  ownParts,
  placeOf,
  remember,
  retire,
  rowElementOf,
  rowOf,
  setterOf,
  shows,
  stateKeys,
};
