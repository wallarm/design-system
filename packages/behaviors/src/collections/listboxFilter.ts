// Ported from UI SDK (vercel-labs/ui, 64223f12), Apache-2.0; modified.
// Ours: string values (R333), and groups nest (R350): a group's items filter and rank the way
// the top level does, separators included.
// Filtering for the listbox engine behind Select, Combobox, Autocomplete,
// Command and TriggerMenu, ranked by score with case and accents folded.
// Listbox, which nobody types into, uses the engine alone.
import { foldText, leadingSpaces } from '../text/match';
import {
  createListboxEngine,
  isGroup,
  isSeparator,
  type ListboxEngineConfig,
  type ListFilter,
  toListItem,
} from './listboxEngine';
import type { ListData, ListItemData } from './listData';

function textMatchesNeedle(text: string, needle: string, mode: 'contains' | 'startsWith') {
  const haystack = foldText(text);
  return mode === 'startsWith'
    ? haystack.startsWith(needle, leadingSpaces(haystack))
    : haystack.includes(needle);
}

// Whether text matches a query the way a filter asks. Case and accents are
// ignored the way the user's language ignores them.
function textMatches(text: string, query: string, mode: 'contains' | 'startsWith'): boolean {
  const needle = foldText(query.trim());
  return !needle || textMatchesNeedle(text, needle, mode);
}

function itemMatchesNeedle(item: ListItemData, needle: string, mode: 'contains' | 'startsWith') {
  if (textMatchesNeedle(item.label, needle, mode)) {
    return true;
  }
  const keywords = item.keywords;
  if (keywords) {
    for (const keyword of keywords) {
      if (textMatchesNeedle(keyword, needle, mode)) {
        return true;
      }
    }
  }
  return false;
}

// How well an item matches a query: 0 hides it, and higher ranks it first.
function itemScore(item: ListItemData, query: string, filter: ListFilter | undefined) {
  if (filter === false || filter === undefined || !query.trim()) {
    return 1;
  }
  if (typeof filter === 'function') {
    const result = filter(item, query);
    return typeof result === 'number' ? Math.max(0, result) : result ? 1 : 0;
  }
  const needle = foldText(query.trim());
  return !needle || itemMatchesNeedle(item, needle, filter) ? 1 : 0;
}

function itemMatches(item: ListItemData, query: string, filter: ListFilter | undefined): boolean {
  return itemScore(item, query, filter) > 0;
}

// The data a list shows for a query: matching items, groups that still have
// some, and separators between what's left. Ranking puts the best first, and
// drops separators once it moves an entry out of the sections they divide.
function filterData(
  data: ListData,
  query: string,
  filter: ListFilter | undefined,
  { rank = false }: { rank?: boolean } = {},
): ListData {
  if (filter === false || filter === undefined) {
    return data;
  }
  const trimmed = query.trim();
  if (!trimmed) {
    return data;
  }
  if (rank) {
    return rankData(data, query, trimmed, filter).list;
  }
  const needle = typeof filter === 'function' ? '' : foldText(trimmed);
  if (typeof filter !== 'function' && !needle) {
    return data;
  }
  const matchesEntry = (entry: ListItemData | string) => {
    if (typeof filter === 'function') {
      const result = filter(toListItem(entry), query);
      return typeof result === 'number' ? result > 0 : !!result;
    }
    return typeof entry === 'string'
      ? textMatchesNeedle(entry, needle, filter)
      : itemMatchesNeedle(entry, needle, filter);
  };
  // Ours: a group's items filter like the top level (R350).
  const filterList = (list: ListData) => {
    const result: ListData = [];
    // A separator waits for the next kept entry, so none leads, trails or doubles.
    let separator: ListData[number] | undefined;
    const keep = (entry: ListData[number]) => {
      if (separator && result.length) {
        result.push(separator);
      }
      separator = undefined;
      result.push(entry);
    };
    for (const entry of list) {
      if (isSeparator(entry)) {
        separator = entry;
        continue;
      }
      if (isGroup(entry)) {
        const items = filterList(entry.items);
        if (items.length) {
          keep({ ...entry, items });
        }
        continue;
      }
      if (matchesEntry(entry)) {
        keep(entry);
      }
    }
    return result;
  };
  return filterList(data);
}

type Ranked = {
  entry: ListData[number];
  score: number;
  separator?: ListData[number];
};

// Sorts by score, best first. Equal scores keep their order, since sort is stable.
const byScore = (a: Ranked, b: Ranked) => b.score - a.score;

// Ours: returns the best score too, so a group, ranked like the top level (R350), takes its
// best item's score, as upstream's group does.
function rankData(
  data: ListData,
  query: string,
  trimmed: string,
  filter: Exclude<ListFilter, false>,
): { list: ListData; score: number } {
  const needle = typeof filter === 'function' ? '' : foldText(trimmed);
  const scoreEntry = (entry: ListItemData | string) => {
    if (typeof filter === 'function') {
      const result = filter(toListItem(entry), query);
      return typeof result === 'number' ? Math.max(0, result) : result ? 1 : 0;
    }
    if (!needle) {
      return 1;
    }
    return (
      typeof entry === 'string'
        ? textMatchesNeedle(entry, needle, filter)
        : itemMatchesNeedle(entry, needle, filter)
    )
      ? 1
      : 0;
  };
  const ranked: Ranked[] = [];
  let ordered = true;
  let best = 0;
  let previousScore = Number.POSITIVE_INFINITY;
  let separator: ListData[number] | undefined;
  const keep = (entry: ListData[number], score: number) => {
    if (score > previousScore) {
      ordered = false;
    }
    previousScore = score;
    best = Math.max(best, score);
    ranked.push({
      entry,
      score,
      separator: ranked.length ? separator : undefined,
    });
    separator = undefined;
  };
  for (const entry of data) {
    if (isSeparator(entry)) {
      separator = entry;
      continue;
    }
    if (isGroup(entry)) {
      const group = rankData(entry.items, query, trimmed, filter);
      if (group.list.length) {
        keep({ ...entry, items: group.list }, group.score);
      }
      continue;
    }
    const score = scoreEntry(entry);
    if (score > 0) {
      keep(entry, score);
    }
  }
  const result: ListData = [];
  if (!ordered) {
    ranked.sort(byScore);
    for (const item of ranked) {
      result.push(item.entry);
    }
    return { list: result, score: best };
  }
  for (const item of ranked) {
    if (item.separator) {
      result.push(item.separator);
    }
    result.push(item.entry);
  }
  return { list: result, score: best };
}

const filtering = { data: filterData, matches: itemMatches };

/** The listbox engine, filtering by `query` the way `filter` asks. */
function createFilteredListbox(config: ListboxEngineConfig) {
  return createListboxEngine(config, filtering);
}

/**
 * Reads a list's `filter` attribute on a custom element: `"false"` keeps
 * every item, one of `modes` filters that way, and any other value, like a
 * bare `filter`, the way `fallback` does.
 */
function filterAttribute<Mode extends string>(modes: readonly Mode[], fallback: NoInfer<Mode>) {
  return (attribute: string | null): Mode | false | undefined => {
    if (attribute === null) {
      return undefined;
    }
    if (attribute === 'false') {
      return false;
    }
    return modes.includes(attribute as Mode) ? (attribute as Mode) : fallback;
  };
}

export {
  flattenData,
  highlightable,
  highlightedValue,
  highlightFromCode,
  type ItemMeta,
  itemKey,
  type Listbox,
  type ListEmptyState,
  type ListEntry,
  type ListFilter,
  type ListGroup,
  type ListSeparator,
  type ListStatusState,
  revealInList,
  toListItem,
} from './listboxEngine';
export { createFilteredListbox, filterAttribute, filterData, itemMatches, textMatches };
