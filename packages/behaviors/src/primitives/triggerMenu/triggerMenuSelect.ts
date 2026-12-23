// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// TriggerMenu's choosing: an item, its arguments one by one, then `onSelect`,
// the insertion and what the item does after.
// Ours: string values only (R333); data items are our nested `ListData` shape (R350).
import { isRecord, prop } from '../../kernel/narrow';
import { changeSource } from '../../kernel/source';
import type { TextEditorAdapter, TextRange, TokenInsert } from '../../text/textEditor';
import { argumentOf, type TriggerLevel, type TriggerLevels } from './triggerMenuLevels';
import type {
  TriggerDefinition,
  TriggerMenuData,
  TriggerMenuDataItem,
  TriggerMenuItemProps,
  TriggerMenuOptions,
} from './triggerMenuPrimitive';

type ItemMeta = TriggerMenuItemProps & { group?: string };
type ChosenItem = TriggerMenuDataItem & {
  onSelect?: ItemMeta['onSelect'];
};
type Pending = PromiseLike<void | Partial<TokenInsert>>;

// Whether a handler returned a Promise (upstream `kernel/action`).
const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  isRecord(value) && typeof value.then === 'function';

// Every data item by key, with what only the data knows, like its arguments.
function itemsByKey(data: TriggerMenuData | undefined, toKey: (value: unknown) => string) {
  const map = new Map<string, TriggerMenuDataItem>();
  const visit = (list: TriggerMenuData) => {
    for (const entry of list) {
      if (typeof entry === 'object' && 'type' in entry) {
        if (entry.type === 'group') {
          visit(entry.items);
        }
        continue;
      }
      const item: TriggerMenuDataItem =
        typeof entry === 'string' ? { value: entry, label: entry } : entry;
      map.set(toKey(item.value), item);
    }
  };
  if (data) {
    visit(data);
  }
  return map;
}

// A token where the editor takes them, else the trigger, the label and a space.
// A token's label is the item's alone; the trigger rides in its data, so a
// token turned back into text gets it back.
function defaultInsert(
  item: TriggerMenuDataItem,
  level: TriggerLevel,
  rule: TriggerDefinition,
  tokens: boolean,
  toKey: (value: unknown) => string,
) {
  const values = Object.values(level.values);
  const trigger = level.continued ? '' : level.match.trigger;
  if (!tokens) {
    return `${[`${trigger}${item.label}`, ...values].join(' ')} `;
  }
  return {
    type: rule.type ?? 'mention',
    value: toKey(item.value),
    label: [item.label, ...values].join(' '),
    data: { trigger, ...(values.length ? { arguments: level.values } : {}) },
  };
}

function createTriggerSelect({
  levels,
  editor,
  options,
  items,
  find,
  highlighted,
  itemProps,
  toKey,
  waiting,
}: {
  levels: TriggerLevels;
  editor: () => TextEditorAdapter | undefined;
  options: () => TriggerMenuOptions;
  // The current level's data items, and an item the listbox knows by key.
  items: () => TriggerMenuData | undefined;
  find: (
    key: string,
  ) => { value: unknown; label: string; keywords?: string[]; disabled: boolean } | undefined;
  // The highlighted item while the list is open.
  highlighted: () => string | null;
  itemProps: (key: string) => ItemMeta | undefined;
  toKey: (value: unknown) => string;
  waiting: (promise: Pending) => void;
}) {
  let writing = false;
  let byKey = itemsByKey(undefined, toKey);
  let byKeyData: TriggerMenuData | undefined;

  // The item a key names: from the data, or a composed item's props.
  function itemFor(key: string) {
    const data = items();
    if (data !== byKeyData) {
      byKeyData = data;
      byKey = itemsByKey(data, toKey);
    }
    const fromData = byKey.get(key);
    if (fromData) {
      return fromData;
    }
    const entry = find(key);
    if (!entry) {
      return undefined;
    }
    const props = itemProps(key);
    // Only a handler the item was given: web components turn any callback into an event.
    const onSelect = props && 'onSelect' in props ? props.onSelect : undefined;
    const composed: ChosenItem = {
      value: toKey(entry.value),
      label: entry.label,
      keywords: entry.keywords,
      disabled: entry.disabled,
      onSelect,
    };
    return composed;
  }

  // Writes to the editor as one step, without following it as a person's edit.
  function write(range: TextRange, content: string | TokenInsert, pending?: Pending) {
    const target = editor();
    if (!target) {
      return;
    }
    writing = true;
    try {
      target.replace(range, content, pending ? { pending } : undefined);
    } finally {
      writing = false;
    }
  }

  // The default insert ends with a space, so it takes the place of one right after the match.
  function spaced(range: TextRange) {
    const text = prop(editor()?.element, 'value');
    return typeof text === 'string' && text[range.end] === ' '
      ? { ...range, end: range.end + 1 }
      : range;
  }

  // Choosing a highlighted item: an item with arguments asks for them first.
  function choose(key: string, event?: MouseEvent | KeyboardEvent, { tab = false } = {}) {
    const level = levels.current();
    if (!level) {
      return;
    }
    const item = itemFor(key);
    if (!item || item.disabled) {
      return;
    }
    if (level.item) {
      return accept(event, { tab, key });
    }
    const at = levels.caret();
    if (at === null) {
      return;
    }
    if (!item.arguments?.length) {
      return complete(item, level, at, event, { tab });
    }
    const text = `${level.match.trigger}${item.label} `;
    write({ start: level.match.start, end: at }, text);
    const start = level.match.start + text.length;
    levels.enter(
      {
        ...level,
        item,
        starts: [start],
        values: {},
        queryStart: start,
        match: { ...level.match, end: start },
      },
      '',
      'item-press',
      'item-press',
      event,
    );
  }

  // Accepts the current argument: the chosen suggestion, else the highlighted one, else the typed text.
  function accept(
    event?: MouseEvent | KeyboardEvent,
    { tab = false, key = highlighted() }: { tab?: boolean; key?: string | null } = {},
  ) {
    // Only an argument level accepts: it has the item that asked.
    const level = levels.current();
    const item = level?.item;
    if (!level || !item) {
      return;
    }
    const argument = argumentOf(level);
    const at = levels.caret();
    if (!argument || at === null) {
      return;
    }
    const query = (levels.textFrom(level.queryStart) ?? '').trim();
    const chosen = key !== null ? itemFor(key) : undefined;
    const value = chosen ? toKey(chosen.value) : argument.allowCustomValue !== false ? query : '';
    if (!value && argument.required) {
      return;
    }
    const values = {
      ...level.values,
      ...(value ? { [argument.name]: value } : {}),
    };
    const label = chosen ? chosen.label : query;
    const index = level.starts.length - 1;
    const rest = item.arguments?.slice(index + 1) ?? [];
    // Enter finishes once only optional arguments are left. Tab moves to the next one.
    const finish = !rest.length || (!tab && rest.every(next => !next.required));
    const text = label ? `${label} ` : '';
    if (text) {
      write({ start: level.queryStart, end: at }, text);
    }
    const next = level.queryStart + text.length;
    if (finish) {
      return complete(item, { ...level, values }, next, event, { tab });
    }
    levels.enter(
      {
        ...level,
        values,
        starts: [...level.starts, next],
        queryStart: next,
        match: { ...level.match, end: next },
      },
      '',
      'item-press',
      'item-press',
      event,
    );
  }

  // Runs the item's and the menu's `onSelect`, inserts, then does what `after` says.
  function complete(
    item: ChosenItem,
    level: TriggerLevel,
    at: number,
    event?: MouseEvent | KeyboardEvent,
    { tab = false } = {},
  ) {
    // A level's rule always exists.
    const rule = options().triggers[level.rule];
    if (!rule) {
      return;
    }
    const range = { start: level.match.start, end: at };
    const match = {
      ...level.match,
      end: at,
      query: level.continued ? (levels.textFrom(level.queryStart) ?? '') : level.match.query,
    };
    let prevented = false;
    let inserted = false;
    let waited: Pending | undefined;
    let canceled = false;
    // `createDetails`' fields, plus `defaultPrevented`, read live after both callbacks. A web
    // component's canceled event cancels the details.
    const selectDetails = {
      reason: 'item-press' as const,
      event,
      source: changeSource('item-press', event),
      trigger: level.match.trigger,
      match,
      item,
      arguments: level.values,
      insert(content: string | TokenInsert) {
        inserted = true;
        write(range, content);
      },
      waitUntil: (promise: Pending) => {
        waited = promise;
      },
      preventDefault: () => {
        prevented = true;
      },
      cancel: () => {
        canceled = true;
      },
      get canceled() {
        return canceled;
      },
      get defaultPrevented() {
        return prevented || inserted || canceled;
      },
    };
    // The item hears first, then the menu. Either can prevent the insertion or return a Promise.
    const results = [
      item.onSelect?.(item.value, selectDetails),
      options().onSelect?.(item.value, selectDetails),
    ];
    let pending = waited;
    for (const result of results) {
      if (isPromise(result)) {
        pending = result;
        break;
      }
    }
    if (pending) {
      waiting(pending);
    }
    if (!selectDetails.defaultPrevented) {
      const custom = rule.insert?.(item, { match, arguments: level.values });
      const content = custom ?? defaultInsert(item, level, rule, !!editor()?.tokens, toKey);
      write(
        custom === undefined && typeof content === 'string' ? spaced(range) : range,
        content,
        typeof content === 'string' ? undefined : pending,
      );
    }
    const after = item.after ?? 'compose';
    if (after === 'continue') {
      const start = levels.caret() ?? at;
      return levels.enter(
        {
          rule: level.rule,
          match: { trigger: level.match.trigger, start, end: start, query: '' },
          queryStart: start,
          starts: [],
          values: {},
          continued: true,
        },
        '',
        'item-press',
        'item-press',
        event,
      );
    }
    levels.end('item-press', event);
    if (after === 'submit' && !tab) {
      editor()?.submit?.(event);
    }
  }

  return { choose, accept, write, isWriting: () => writing };
}

export { createTriggerSelect };
