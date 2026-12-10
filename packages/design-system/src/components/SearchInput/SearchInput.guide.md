---
examples: [WithValue, CustomPlaceholder, Sizes, Disabled]
---

## About

SearchInput is a text field for narrowing what is on screen by a word: a list, a table, a navigation panel. It has a magnifying glass on the left and a clear button that appears once something is typed.

It reports every keystroke as a plain string, so the results can follow the typing. There is no submit step and no error state.

| Option | What it gives |
| --- | --- |
| `value`, `onChange` | The query as a string, on every change |
| `onClear` | A call when the clear button is pressed, before the value becomes empty |
| `placeholder` | "Search" by default. Say what is searched when it is not obvious |
| `size` | `default`, `medium`, `small` |
| `disabled` | The dimmed, locked state, with no clear button |

## Best practices

- Do: Use for a free-text query over one collection the user is looking at.
- Do: Place it directly above the thing it narrows, so the link between the two is seen.
- Do: Update the results as the user types. When each query goes to a server, wait a moment between keystrokes and show the list as loading.
- Do: Show an empty state with the query in it when nothing matches.
- Don't: Use for filtering by fields and conditions, like "status is blocked". Use `FilterInput` instead.
- Don't: Use for a search across the whole product. Use `SearchModal` instead.
- Don't: Use a plain `Input` with a "Search" placeholder. It has no icon to say what it is and no way to clear it in one click.
- Don't: Use for text that is saved, like a name. Use `Input` instead.

### A search field looks like one

The magnifying glass says what the field does before the user reads anything.

```dodont
do: SearchField | The icon marks it as search, and one click clears the query.
dont: PlainField | A plain input reads as a form field waiting for a value.
```

## Content

- The placeholder is "Search" or "Search" plus the thing: "Search rules". No trailing dots.
- Keep it short. A long hint is cut off at small widths.
- Do not put instructions in the placeholder. It is gone after the first character.

## Accessibility

SearchInput is a native text input, so the keyboard works as in any text field.

### Focus

- The field is one tab stop with the same 3px ring as `Input`.
- The clear button is skipped by [[Tab]] and is reached with the pointer. From the keyboard the query is cleared by selecting and deleting it.
- A disabled field is skipped by [[Tab]].

### Screen readers

- The field is announced as a text field. It has no label of its own: the name comes from your `aria-label` or from a `Field` around it.
- The clear button is named "Clear". While the field is empty it is hidden from screen readers.

### Your part

- Do: Pass an `aria-label` that says what is searched: "Search rules". A placeholder is not a reliable name.
- Do: Say how many results are left, in text near the list, so the change is not silent.
- Don't: Move focus away from the field while the user is typing.

## Related

- `FilterInput`: for filtering by fields, operators and values.
- `SearchModal`: for search across the whole product.
- `Input`: for a plain line of text.
- [Filtering](/patterns/filtering): how search and filters sit together above a list.
