# Text

How a component matches, finds and highlights what someone typed, in their language. Every helper here is pure and server safe; none needs a DOM except the ones that read an element.

## Matching What Was Typed

Matching folds text the way the user's language does, through `Intl.Collator` at base sensitivity: `"lodz"` finds `"Łódź"` in English, while Swedish keeps `ä` apart from `a`. Folding keeps every character in place, so a range found in the folded text is the same range in the label — which is what highlighting needs.

- `matchRanges(text, query, mode)` — the ranges of `text` the query matched: `'contains'` (the first place it appears), `'startsWith'` (the start) or `'fuzzy'` (a whole match where there is one, else each letter in order). Empty when nothing matched.
- `matchSegments(text, ranges)` — the text split into matched and unmatched pieces, in order, ready to render.
- `foldText(text)` folds in the user's language; `createFolder(locale)` folds in another; `setMatchLocale(locale)` switches every match on the page.

```tsx title="Highlight.tsx"
import { matchRanges, matchSegments } from '@wallarm-org/behaviors';

/** An item's label with the part that matched the query marked. */
export function Highlight({ label, query }: { label: string; query: string }) {
  const segments = matchSegments(label, matchRanges(label, query, 'contains'));
  return (
    <span>
      {segments.map((segment, index) =>
        segment.match ? (
          <mark key={index}>{segment.text}</mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </span>
  );
}
```

## Searching a Tree

`pathSearch(nodes, query, { mode, branches })` searches a tree and returns the matches as a flat list in tree order, each with the values and labels of its path from the root, so a result row can say where it lives:

```ts title="cities.ts"
import { PATH_SEPARATOR, type PathNode, pathSearch } from '@wallarm-org/behaviors';

const places: PathNode[] = [
  {
    value: 'eu',
    label: 'Europe',
    children: [
      { value: 'ams', label: 'Amsterdam' },
      { value: 'ber', label: 'Berlin' },
    ],
  },
];

/** "Europe › Amsterdam" for "ams". */
export const placesMatching = (query: string) =>
  pathSearch(places, query).map(match => match.labels.join(PATH_SEPARATOR));
```

Disabled nodes are matched and searched through; a select's content node (a custom range) never matches, since it has no value to pick.

## Typeahead

Typing on a focused list moves to the next item whose label starts with what was typed, as the APG describes for menus, listboxes and trees. Most primitives already do it (roving focus takes `typeahead: () => true`). For a list of your own, `createTypeahead(timeout)` returns `search(key, labels, current)`: it builds a query that clears after `timeout` ms (500 by default), and pressing the same character again steps through the items that start with it.

```ts title="typeahead.ts"
import { createTypeahead, isTypeaheadKey, labelOf } from '@wallarm-org/behaviors';

const search = createTypeahead();

/** The item to focus for a key press in `items`, or -1. */
export function itemFor(event: KeyboardEvent, items: HTMLElement[], current: number): number {
  if (!isTypeaheadKey(event)) return -1;
  return search(event.key, items.map(labelOf), current);
}
```

- `isTypeaheadKey(event)` — one printable character with no shortcut modifier.
- `labelOf(el)` — what a person would type to find an item: its visible text with whitespace collapsed, or its `aria-label` when it shows none. It skips text marked `aria-hidden`, like a shortcut hint.
- `search.active()` says a query is in progress, so Space continues it instead of pressing.

## Ranking by How Well It Matches

`fuzzyScore(text, query)` scores a match from 0 (none) to 1 (the same text): the whole text first, then a prefix, a word that starts with the query, any substring, and last the query's letters in order, so "gp" finds "Git push". `fuzzyFilter({ label, keywords }, query)` scores an item, keywords a little below the label. Combobox and autocomplete take `filter: 'fuzzy'` and sort by it; for a list of your own, drop the zeros and sort the rest:

```ts title="rank.ts"
import { fuzzyFilter } from '@wallarm-org/behaviors';

interface Item {
  label: string;
  keywords?: string[];
}

/** The items that match `query`, best first. */
export function rank(items: Item[], query: string): Item[] {
  return items
    .map(item => ({ item, score: fuzzyFilter(item, query) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(entry => entry.item);
}
```

## The Caret in a Text Field

A menu that opens at the caret, like `@` mentions, needs to read the text before the caret, find where the caret is on screen and replace a range so Cmd+Z undoes it. `TextEditorAdapter` is that contract; the trigger menu reads every editor through it. `textFieldAdapter(field)` is one for an `<input>` or a `<textarea>`, `TokenInputEditor` brings its own, and a code editor wraps its own API in the same shape.

- `createCaretRects(field)` — the caret's rectangle at an offset, in viewport coordinates, measured through a mirror and cached.
- `insertText(field, range, text)` — replaces a range as one native edit the browser can undo; writing `value` would empty its undo stack.
- `textDiff(before, after)` — the range of `before` that changed and what replaced it.
- `createUndoStack()` — an undo history of your own, for an editor whose edits the browser doesn't see.

```ts title="caret.ts"
import { textFieldAdapter } from '@wallarm-org/behaviors';

/** Replaces the word before the caret with `word`, as one step Cmd+Z undoes. */
export function completeWord(field: HTMLTextAreaElement, word: string) {
  const editor = textFieldAdapter(field);
  const selection = editor.selection();
  const before = editor.textBefore(50);
  if (!selection || !before) return;
  const start = before.offset + before.text.search(/\S*$/);
  editor.replace({ start, end: selection.end }, word);
}
```

`subscribe(listener)` reports each edit with `user: true` only for what a person typed, pasted or dictated, and composition start and end, so a trigger typed while an input method composes opens nothing.

## Filter Tokens

A filter bar's text, like `status:active method!=GET`, becomes typed tokens in a `tokenInput` through `filterCodec(fields)`: a known field with an operator it takes is one token, an unknown field stays text, and a value its field rejects stays as an `unresolved` token so the user sees it. `filterToken(parts, fields)` builds one, `filterTokenParts(token)` reads one back, and `filterTokenProblems(parts, fields)` says what's wrong. Fields are shaped like the design system FilterInput's.

```ts title="filters.ts"
import { type FilterField, filterCodec, filterTokenParts, toText } from '@wallarm-org/behaviors';

const fields: FilterField[] = [
  { name: 'status', label: 'Status', type: 'enum', options: ['active', 'blocked'] },
  { name: 'code', label: 'Code', type: 'integer' },
];
const codec = filterCodec(fields);

/** The filters in pasted text, and the same text written back. */
export function readFilters(text: string) {
  const value = codec.parse(text);
  const filters = value.flatMap(part =>
    typeof part === 'string' ? [] : [filterTokenParts(part)].filter(found => found !== null),
  );
  return { filters, text: toText(value, codec) };
}
```

Pass the codec as `codec` to `tokenInput` so copy, paste and the form value use it.

## The Page's Language

Components that format or match text read the language from the page, not the server: `pageLocale(el)` is the nearest `lang` attribute (read through a parser that accepts `en_US` and `en-US@posix`, which every `Intl` constructor rejects), else the user's language. A primitive keeps it in state: `bindPageLocale(el, set)` in the root's `bind` reads it once the root is in the document, and `localeOf(state)` gives `state.locale ?? state.pageLocale ?? 'en-US'` — English until then, so the server's markup never depends on the server's language and the first client render matches it.

Numbers have their own guide: [Number](number.md). Dates, times and their segments are in the `date` helpers (`formatDate`, `parseDate`, `monthGrid`, `datePattern`) and the `dateInput` and `calendar` primitives.
