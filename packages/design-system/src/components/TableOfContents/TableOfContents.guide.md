---
examples: [Numbered, Levels, Minimized, LongLabels, LongList, WithScrollSpy, WithSegmentedTabs]
---

## About

TableOfContents lists the sections of one long page, such as a report, marks the one being read and jumps to a section on click. It stands beside the content as a narrow column. All the sections stay on the page; when only one should show at a time, that is `Tabs`.

It does not watch scrolling itself. The page tells it which section is active, usually with the `useScrollSpy` hook. The button in its corner folds it into a strip of dashes.

| Option | What it gives |
| --- | --- |
| `value`, `onValueChange` | The active section, and the click on a section |
| `view`, `defaultView` | `full` rows, or `minimized` dashes with the rows in a popover |
| `title` | The header text, "On this page" by default |
| `level` on an item | `2` indents a subsection under its parent |
| `number` on an item | A section number before the label, such as "1.1" |

## Anatomy

| Element | Description |
| --- | --- |
| `TableOfContents` | Required. The column: the header with the fold button, then the list. |
| `TableOfContentsItem` | Required. One section. Its `value` is the id of the section, and the link points to it. |

## Best practices

- Do: Use on a long page read from top to bottom, with four or more sections worth jumping between.
- Do: Pass the active section in `value`. Without it no row is marked.
- Do: Keep to two levels. A deeper outline belongs in the content, not in the rail.
- Do: Give the list a height from its parent on a long page. The list scrolls inside and the header stays.
- Don't: Use when one section shows at a time. Use `Tabs` or `SegmentedTabs` instead.
- Don't: Use for the steps of a flow. Use `Stepper` instead.
- Don't: Use to move between pages. Use `Breadcrumbs` to go up, or the `AppShell` navigation.
- Don't: Use for a tree the user opens and closes. Use `TreeView` instead.

### Mark the section being read

The rail is a "you are here" sign as much as a list of links.

One indicator travels along the rail to the active row, resizing to fit one- or
two-line labels. Changes take 200ms and can reverse while moving. Opening the
list places the indicator directly at the active row; reduced motion makes it
jump between rows. Without an active `value`, the indicator is hidden.

```dodont
do: ActiveSection | The active row is dark with a mark on the rail, so the user knows their place.
dont: NoActiveSection | With no `value` every row looks the same, and the list is only links.
```

## Content

- Repeat the section heading, shortened if needed. A label wraps to two lines, then is cut.
- Sentence case, no period at the end.
- Number all the sections or none.

## Accessibility

TableOfContents is a navigation landmark with a list of native links, so it is reached and used from the keyboard.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the fold button, then to each section link |
| [[Shift]] [[Tab]] | Moves focus back |
| [[Enter]] on a link | Jumps to the section |
| [[Enter]] or [[Space]] on the fold button | Switches between the rows and the dashes |

### Focus

- Keyboard focus draws a 3px ring around the row and fills it like hover.
- In the minimized view the dashes take no focus, and their popover opens on hover or tap only. From the keyboard, the fold button brings the rows back.

### Screen readers

- The column is announced as navigation, named by `title` or by `aria-label` when you pass one.
- The active link carries `aria-current="location"`.
- The fold button has the same name and reports its state as expanded or collapsed. The dashes are hidden.

### Your part

- Do: Give every section on the page the id its item points to. The link of an item is `#` plus its `value`.
- Do: Pass `aria-label` when a page has more than one table of contents.
- Don't: Start the page minimized when the outline is the main way around it. The dashes hold no text.
- Don't: Rely on the number alone. Every item needs a label.

## Related

- `Tabs`: sections shown one at a time.
- `Stepper`: sections that are steps in order.
- `TreeView`: a hierarchy the user opens and closes.
- `Breadcrumbs`: the way up from a page.
