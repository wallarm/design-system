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

## The Page's Language

Components that format or match text read the language from the page, not the server: `pageLocale(el)` is the nearest `lang` attribute (read through a parser that accepts `en_US` and `en-US@posix`, which every `Intl` constructor rejects), else the user's language. A primitive keeps it in state: `bindPageLocale(el, set)` in the root's `bind` reads it once the root is in the document, and `localeOf(state)` gives `state.locale ?? state.pageLocale ?? 'en-US'` — English until then, so the server's markup never depends on the server's language and the first client render matches it.

Numbers have their own guide: [Number](number.md). Dates, times and their segments are in the `date` helpers (`formatDate`, `parseDate`, `monthGrid`, `datePattern`) and the `dateInput` and `calendar` primitives.
