// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// TriggerMenu's match and its levels: the trigger's own, the arguments of a
// chosen item, and a level that continues after an inserted item. It follows
// the editor's edits and caret, remembers dismissed matches, and decides when
// a match starts, changes or ends. Opening, items and announcements belong to
// the state module, which it calls back.
// Ours: string values only (R333), and the types below are upstream's from
// trigger-menu.ts, declared here until the primitive (Task 20) moves them.
import type { AsyncOptionsContext } from '../../behaviors/asyncOptions';
import type { ListFilter } from '../../collections/listboxEngine';
import type { ListItemData } from '../../collections/listData';
import type { ChangeSource } from '../../kernel/types';
import type { EditorChange, TextEditorAdapter, TokenInsert } from '../../text/textEditor';
import {
  type DismissedMatch,
  findTriggerMatch,
  isValidQuery,
  lookBehind,
  mapDismissed,
  type TriggerMatch,
  type TriggerRule,
} from './triggerMatch';

/** What an item does once it, and any arguments it asks for, are chosen. */
type TriggerAfter = 'compose' | 'continue' | 'submit';

/** A suggestion, as data. */
type TriggerMenuDataItem = ListItemData & {
  /**
   * After choosing it: `"compose"` closes the menu, `"continue"` keeps it open and lists the same
   * trigger's items for the text typed after it, and `"submit"` asks the editor to send. Tab never submits.
   * @defaultValue "compose"
   */
  after?: TriggerAfter;
  /** Typed arguments asked for in order once it's chosen, like `/model <name>`. */
  arguments?: TriggerArgument[];
};

/** Suggestions as data: items, plain strings, groups and separators. */
type TriggerMenuData = (
  | string
  | TriggerMenuDataItem
  | { type: 'separator' }
  | { type: 'group'; label?: string; items: TriggerMenuData }
)[];

/** Loads suggestions for a query. Aborted when a newer query replaces it. */
type TriggerItemsLoader = (
  query: string,
  context: AsyncOptionsContext,
) => Promise<TriggerMenuData> | TriggerMenuData;

/** An argument an item asks for once chosen, like Discord's options. */
type TriggerArgument = {
  /** The name it's reported under in `details.arguments`. */
  name: string;
  /** Ghost text shown at the caret until it's typed. Defaults to `<name>`. */
  hint?: string;
  /**
   * Whether Enter can finish the command without it.
   * @defaultValue false
   */
  required?: boolean;
  /** Suggestions for it, as data or a loader. Without them, it's free text and no list shows. */
  items?: TriggerMenuData | TriggerItemsLoader;
  /**
   * Whether text that matches no suggestion is accepted, like a combobox's custom value.
   * @defaultValue true
   */
  allowCustomValue?: boolean;
};

/** A trigger: where it matches, what it lists and what choosing inserts. */
type TriggerDefinition = TriggerRule & {
  /**
   * The kind of token choosing an item inserts, where the editor takes tokens.
   * @defaultValue "mention"
   */
  type?: string;
  /** Suggestions as data, or a loader given the query and an AbortSignal. Without them, the composed items show. */
  items?: TriggerMenuData | TriggerItemsLoader;
  /**
   * How typing narrows data items. Loaded items aren't filtered.
   * @defaultValue "contains"
   */
  filter?: ListFilter;
  /** What replaces the trigger and query. Defaults to a token where the editor takes tokens, else the trigger, the label and a space. */
  insert?: (
    item: TriggerMenuDataItem,
    details: { match: TriggerMatch; arguments: Record<string, string> },
  ) => string | TokenInsert;
};

/** Why a trigger menu opened or closed. */
type TriggerMenuOpenChangeReason =
  | 'input-change'
  | 'caret-move'
  | 'item-press'
  | 'escape-key'
  | 'close-press'
  | 'outside-press'
  | 'focus-out'
  | 'window-blur'
  | 'anchor-hidden'
  | 'imperative'
  | 'shortcut';

/** Why a trigger menu's query changed. */
type TriggerMenuQueryChangeReason = 'input-change' | 'item-press' | 'imperative';

/** What `onSelect` receives besides the value. */
type TriggerMenuSelectDetails = {
  /** The trigger that opened the menu, like `"@"`. */
  trigger: string;
  /** The trigger, the query and their range in the text, which the insertion replaces. */
  match: TriggerMatch;
  /** The chosen item. */
  item: TriggerMenuDataItem;
  /** The arguments typed or chosen for it, by name. */
  arguments: Record<string, string>;
  /** Replaces the match with your own text or token now, instead of the default insertion. */
  insert: (content: string | TokenInsert) => void;
  /** Inserts the token as pending until `promise` settles, like returning it. */
  waitUntil: (promise: PromiseLike<void | Partial<TokenInsert>>) => void;
  /** The key or click that chose it. */
  event?: KeyboardEvent | MouseEvent;
  /** How the user chose it. */
  source: ChangeSource;
  /** Skips the default insertion. */
  preventDefault: () => void;
  /** Whether `preventDefault()` was called, or `insert()` replaced the match. */
  readonly defaultPrevented: boolean;
};

/** Props of an item. */
type TriggerMenuItemProps = {
  /** What `onSelect` receives when the item is chosen. */
  value: string;
  /** The text inserted and matched, when the content isn't plain text. */
  label?: string;
  /** More words filtering matches. */
  keywords?: string[];
  /** Keeps the item from being chosen. It can still be highlighted, as the listbox pattern asks. */
  disabled?: boolean;
  /** Runs before the menu's `onSelect`. `details.preventDefault()` skips the default insertion. */
  onSelect?: (
    value: string,
    details: TriggerMenuSelectDetails,
  ) => void | Promise<void | Partial<TokenInsert>>;
};

/**
 * The options selection reads. Ours: only the two `createTriggerSelect` uses; the primitive
 * (Task 20) declares the rest.
 */
type TriggerMenuOptions = {
  /** The texts that open the menu, and what each one lists. */
  triggers: TriggerDefinition[];
  /**
   * Runs when an item, with every required argument, is chosen. The default insertion follows
   * unless `details.preventDefault()`. Return a Promise and a token is inserted at once as pending,
   * updated with what it resolves to and removed if it rejects; the menu closes either way.
   */
  onSelect?: (
    value: string,
    details: TriggerMenuSelectDetails,
  ) => void | Promise<void | Partial<TokenInsert>>;
};

/** One level of a match. */
type TriggerLevel = {
  // Which trigger matched.
  rule: number;
  match: TriggerMatch;
  // Where the current level's query starts.
  queryStart: number;
  // The item whose arguments are being typed, and where each one started.
  item?: TriggerMenuDataItem;
  starts: number[];
  values: Record<string, string>;
  // A level after `after: "continue"`, which has no trigger text of its own.
  continued?: boolean;
};

// The argument a level asks for, if it's an argument level.
const argumentOf = (level: TriggerLevel | null) =>
  level?.item?.arguments?.[level.starts.length - 1] as TriggerArgument | undefined;

// The level for a match the trigger itself makes.
const triggerLevel = (found: { rule: number; match: TriggerMatch }): TriggerLevel => ({
  rule: found.rule,
  match: found.match,
  queryStart: found.match.start + found.match.trigger.length,
  starts: [],
  values: {},
});

function createTriggerLevels({
  editor,
  rules,
  isWriting,
  apply,
  close,
}: {
  editor: () => TextEditorAdapter | undefined;
  rules: () => readonly TriggerRule[];
  // The menu is writing to the editor, so the edits it reports are its own.
  isWriting: () => boolean;
  // Shows a level and its query: state, items and whether the list opens.
  apply: (
    level: TriggerLevel,
    query: string,
    reason: TriggerMenuQueryChangeReason,
    open: TriggerMenuOpenChangeReason,
    event?: Event,
  ) => void;
  // Ends the match and closes the list.
  close: (reason: TriggerMenuOpenChangeReason, event?: Event) => void;
}) {
  let current: TriggerLevel | null = null;
  let dismissed: DismissedMatch[] = [];

  // The caret, or null while the editor is unfocused or has a selection.
  function caret() {
    const selection = editor()?.selection();
    return selection && selection.start === selection.end ? selection.end : null;
  }

  // The text between `start` and the caret.
  function textFrom(start: number) {
    const at = caret();
    if (at === null || at < start) {
      return null;
    }
    const before = editor()?.textBefore(at - start);
    return before && before.offset === start ? before.text : null;
  }

  function matchAtCaret() {
    if (caret() === null) {
      return null;
    }
    const before = editor()?.textBefore(lookBehind(rules()));
    return before ? findTriggerMatch(before.text, before.offset, rules()) : null;
  }

  function enter(
    level: TriggerLevel,
    query: string,
    reason: TriggerMenuQueryChangeReason,
    open: TriggerMenuOpenChangeReason,
    event?: Event,
  ) {
    current = level;
    apply(level, query, reason, open, event);
  }

  // Ends the match. Escape also remembers it as dismissed, so it stays closed
  // until its trigger is deleted or retyped.
  function end(reason: TriggerMenuOpenChangeReason, event?: Event, { dismiss = false } = {}) {
    const level = current;
    if (dismiss && level && !level.continued) {
      const at = caret() ?? level.match.end;
      dismissed.push({
        trigger: level.match.trigger,
        start: level.match.start,
        end: Math.max(at, level.match.end),
      });
    }
    current = null;
    close(reason, event);
  }

  // Opens the match at the caret, even a dismissed one, like for a shortcut or a controller.
  function reopen(reason: TriggerMenuOpenChangeReason, event?: Event) {
    const found = matchAtCaret();
    if (!found) {
      return false;
    }
    dismissed = dismissed.filter(entry => entry.start !== found.match.start);
    enter(
      triggerLevel(found),
      found.match.query,
      reason === 'shortcut' ? 'input-change' : 'imperative',
      reason,
      event,
    );
    return true;
  }

  // An edit moves dismissed matches, then finds the match at the caret. A
  // match opens only when a person's edit touched it: never on focus, a caret
  // move, a program's edit or a collaborator's.
  function onInput(change: Extract<EditorChange, { type: 'input' }>) {
    dismissed = dismissed.flatMap(
      entry => mapDismissed(entry, change.range, change.inserted.length) ?? [],
    );
    if (isWriting() || editor()?.composing()) {
      return;
    }
    if (current?.item || current?.continued) {
      return followLevel(change.user);
    }
    const found = matchAtCaret();
    const isDismissed =
      !!found &&
      dismissed.some(
        entry => entry.start === found.match.start && entry.trigger === found.match.trigger,
      );
    const editEnd = change.range.start + change.inserted.length;
    const touched =
      !!found && change.range.start <= found.match.end && editEnd >= found.match.start;
    const same =
      !!found &&
      current?.match.start === found.match.start &&
      current.match.trigger === found.match.trigger;
    if (!found || isDismissed || (!same && !(change.user && touched))) {
      if (current) {
        end('input-change');
      }
      return;
    }
    enter(triggerLevel(found), found.match.query, 'input-change', 'input-change');
  }

  // An argument level or a continued level follows the caret from where it started.
  function followLevel(user: boolean) {
    const level = current!;
    const at = caret();
    if (at === null) {
      return end('input-change');
    }
    if (at < level.queryStart) {
      return user ? stepBack() : end('input-change');
    }
    const query = textFrom(level.queryStart) ?? '';
    if (
      query.includes('\n') ||
      // Ours: `!` for noUncheckedIndexedAccess; a level's rule always exists.
      (level.continued && !isValidQuery(query, rules()[level.rule]!))
    ) {
      return end('input-change');
    }
    enter({ ...level, match: { ...level.match, end: at } }, query, 'input-change', 'input-change');
  }

  // Backspace past an argument's start goes back to the previous argument, or to the item.
  function stepBack() {
    const level = current!;
    if (level.continued) {
      return end('input-change');
    }
    if (level.starts.length > 1) {
      const starts = level.starts.slice(0, -1);
      const values = { ...level.values };
      // Ours: `!` for noUncheckedIndexedAccess; a level has an argument per start.
      delete values[level.item!.arguments![starts.length - 1]!.name];
      const queryStart = starts.at(-1)!;
      return enter(
        { ...level, starts, values, queryStart },
        textFrom(queryStart) ?? '',
        'input-change',
        'input-change',
      );
    }
    current = null;
    const found = matchAtCaret();
    if (!found) {
      return end('input-change');
    }
    enter(triggerLevel(found), found.match.query, 'input-change', 'input-change');
  }

  // The caret left the match: closes with `caret-move`. A caret still in the
  // same match stays, which also covers a caret reported before the text.
  function onSelection() {
    if (!current || isWriting()) {
      return;
    }
    const at = caret();
    if (at === null || at < current.queryStart) {
      return end('caret-move');
    }
    if (current.item || current.continued) {
      return;
    }
    if (matchAtCaret()?.match.start !== current.match.start) {
      end('caret-move');
    }
  }

  return {
    current: () => current,
    caret,
    textFrom,
    matchAtCaret,
    enter,
    end,
    reopen,
    onEditorChange(change: EditorChange) {
      if (change.type === 'input') {
        onInput(change);
      } else if (change.type === 'selection') {
        onSelection();
      }
    },
  };
}

type TriggerLevels = ReturnType<typeof createTriggerLevels>;

export {
  argumentOf,
  createTriggerLevels,
  type TriggerAfter,
  type TriggerArgument,
  type TriggerDefinition,
  type TriggerItemsLoader,
  type TriggerLevel,
  type TriggerLevels,
  type TriggerMenuData,
  type TriggerMenuDataItem,
  type TriggerMenuItemProps,
  type TriggerMenuOpenChangeReason,
  type TriggerMenuOptions,
  type TriggerMenuQueryChangeReason,
  type TriggerMenuSelectDetails,
};
