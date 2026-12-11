---
examples: [CollectionEmpty, NoFilterResults, Minimal, NoResultsExamples, Medallion]
---

## About

EmptyState is what a region shows when it has nothing to show: a list with no items yet, a search that matched nothing, a chart with no data. It says what is empty and what to do next. When the whole screen cannot render, that is a `UtilityPage`, not an empty state.

It is built from parts, and `type` sets the scale for all of them: a page-level state with an icon, actions and a link, or a compact one for the inside of a card or a menu.

| Option | What it gives |
| --- | --- |
| `type='collection-empty'` | The page-level state, 256px to 560px wide: icon tile, title, description, actions, link |
| `type='no-results'` | The compact state, 240px wide, for a card, a chart or an option list |

## Anatomy

| Element | Description |
| --- | --- |
| `EmptyStateIllustration` | Optional. A small raised tile that holds one icon. |
| `EmptyStateMessage` | Required. Groups the title and the description. |
| `EmptyStateTitle` | Optional. One short line that names the state. |
| `EmptyStateDescription` | Optional. One or two sentences on what happened and what to do. |
| `EmptyStateActions` | Optional. A centered row for your `Button`s. |
| `EmptyStateLink` | Optional. A `Link` to documentation, under the actions. |

## Best practices

- Do: Use wherever a region would otherwise say a bare "No data": a table, a card grid, a chart, an option list.
- Do: Pick the scale by the place. A page or a section gets `collection-empty`, the inside of a card or a menu gets `no-results`.
- Do: Offer one main action, and at most one quiet one beside it.
- Do: Keep the compact state light: a title and a line, usually with no icon and no buttons.
- Do: Put documentation in `EmptyStateLink`, not in a button.
- Don't: Use while the data is still loading. Use `Skeleton` instead: empty and unknown are different states.
- Don't: Use when the whole screen failed or is forbidden. Use `UtilityPage` instead.
- Don't: Use for a passing message such as "Saved" or "Nothing new". Use `Toast` instead.

### No create action when a filter matched nothing

The data exists and the query hides it, so the way out is to change the query.

```dodont
do: ResetOnNoResults | Reset filters brings the hidden items back.
dont: CreateOnNoResults | A create button suggests the list is empty, and it is not.
```

## Content

- Title: five words or fewer, no period. An invitation for a first use ("Explore your APIs"), a plain statement when nothing matched ("No attacks found").
- Description: what happened and how to move on, in one or two sentences. Do not repeat the title.
- Action: a verb and an object, "Reset filters", "Add rule".
- Stay calm and blame-free. No "Oops" and no jokes on an error.

## Accessibility

EmptyState is a status region, so screen readers can announce it when it appears; it has no keyboard behavior of its own.

### Screen readers

- The root has `role="status"`, so its text is read out politely when the state replaces the content.
- The title is a paragraph, not a heading. It does not appear in the page outline.
- The message must make sense without the icon.

### Your part

- Do: Write a title and a description that explain the state on their own.
- Do: Give every action a label that says what it does.
- Don't: Carry meaning in the icon alone.
- Don't: Hide the only way out behind a link. The main action is a `Button`.

## Related

- [Empty states](/patterns/empty-states): which state to show for each cause, with the wording.
- `UtilityPage`: the whole screen is the error.
- `Skeleton`: the region is still loading.
- `Table`: shows an empty state in its `TableEmptyState` slot.
