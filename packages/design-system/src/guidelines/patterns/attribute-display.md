---
title: Attribute display
description: Use when you add a column to a table and have to choose its cell, its width and what it shows when the value is missing, long or one of many.
components: [Table, Link, Badge, Tag, OverflowList, Avatar, AvatarName, AvatarDescription, NumericBadge, MetricSparkline, Button, Code, InlineCodeSnippet, Ip, IpAddress, IpCountry, Country, HttpMethod, ResponseCode, ParameterPath, FormatDateTime, FormatDuration, FormatNumber, Switch, Text]
keywords: [attribute, column, cell, cell renderer, table cell, which component, status, status vocabulary, severity, ip, id, date, last seen, count, roles, tags, column width, min width, max width, stretch, grow, empty value, em dash, not applicable, calm table, noisy table, one attribute one look]
order: 21
---

# Attribute display

One attribute, one look. A status, an IP or a "last seen" reads the same in every table of the product. The cells live in a catalog; this page holds the rules around them.

## When to use

| Need | Use | Not |
| --- | --- | --- |
| The cell for a column | The catalog: `get_attribute_display` in the design-system MCP server, or `attributes.json` | A cell made up for one table |
| The same attribute in a drawer, a card or a page header | [Attributes outside tables](./attributes-outside-tables.md) | A second look |
| An attribute the catalog lacks | "Not in the catalog" below | A new badge color or a new icon |
| The table around the cells | [Entity table](./entity-table.md) | This pattern |

## Rules

**The cell**

- Take the cell from the catalog as written: component, props and width.
- A status is `Badge variant='dotted' type='secondary'` and always has a leading mark: the dot, or an icon when a person has to act. **Never** a bare word.
- Status words and colors come from the status vocabulary in the catalog. One word a state: "Active" for objects, "Enabled" for rules and settings.
- Color belongs to status and severity. A classification (attack type, protocol, role, label) is a `Tag`; a plain type is text.
- The name in the first column is `Link type='table' size='md'`: primary at rest, underlined on hover.
- All text in a table is 14px: `Text size='sm'`, `Link size='md'`, `Code size='m'`. `Link` and `Text` default to 16px, so always pass the size. The one place for 16px is the title of a group row that expands and collapses (`renderGroupRow`).
- Several values go in an `OverflowList`: what fits, then "+N" that opens the whole list.
- Dates and numbers are never formatted by hand. Pick the `FormatDateTime` format by the question: how long ago (`relative`), what moment (`datetime`, `layout='inline'`), what day (`date`). `FormatNumber` shortens from 1,000.
- No value and not applicable look the same: `'—'` (em dash). An absence that is the answer is a muted word: "Never", "None". Zero is `0`.

**Width**

- Every column has `size`, `minSize` and `maxSize` from the catalog. Pass `stretch={false}`: columns keep their width and the spare room stays on the right.
- One column grows: the first. A description may be the second. **Never** let status, date, count or ID columns stretch.
- A fixed column (method, response code, status, severity, counts, switch, order number) has one width; for a status it fits the longest label of that table.
- Too narrow: growing columns shrink to `minSize`, then the table scrolls sideways with the first column pinned.

**Row height**

- Two heights: 36px for one line, 56px for two (14px over a 12px secondary line). The header is 32px. **Never** a third.
- In a two-line row a one-line cell stays on the first line, at the top. Only the 24px icon of a two-line cell centers on both lines.

**Calm table: check before you ship**

- At most two colored columns: status and severity.
- Badges and tags in at most half of the columns.
- One link a row, in the first column. A second only when it leads to another object.
- Two-line cells in the first column only, or in every column. Never mixed.
- An icon only where it carries meaning. No bold and no Medium in cell text: Regular 14px, the name too.
- Row actions sit in the row menu. Buttons and switches in rows are rare exceptions.

**Not in the catalog**

Answer in order and stop at the first yes.

1. Is it the object's name? `Link type='table' size='md'` in the first column.
2. A person? `Avatar size='sm'` with `AvatarName`: the photo, or one initial. A service? Its icon from the icon set, with no plate, then the name.
3. A state that changes over time? Status badge with a word from the vocabulary.
4. A level of harm or urgency? Severity badge.
5. A moment or a length of time? `FormatDateTime` or `FormatDuration`.
6. An amount? `FormatNumber`.
7. A value someone copies or types elsewhere (ID, key, path)? `InlineCodeSnippet` if copied, else `Code`.
8. One of a known short set people filter by? `Tag`.
9. Several of them? `OverflowList` of `Tag`.
10. Anything else is `Text size='sm'`; a long one is truncated to one line.

**Adding to the catalog**

- Once is an exception: build the cell by the steps above. On a second screen it is a candidate: file a WDS ticket, "Attribute catalog — <name>".
- A candidate has a name, a cell of public components, three widths, its long, several and empty looks, its look outside a table and its editor.

## Examples

The whole catalog in one table: a column an attribute, a row a kind of value.

```story
Catalog
```

The status vocabulary.

```story
Statuses
```

Formats for dates, numbers and the three kinds of nothing.

```story
Formats
```

A security table. Columns keep their widths.

```story
Default
```

A people table: tags fold into "+N", the ID copies on click.

```story
People
```

Missing and not applicable values are an em dash; "Never" is a muted word; zero stays zero.

```story
EmptyValues
```

## States

| State | Show | Example component |
| --- | --- | --- |
| No value, not applicable | `'—'` in secondary text | `Text` |
| Absence is the answer | A muted word: "Never", "None" | `Text` |
| Value too long | One line, truncated; the full value in a tooltip | `OverflowTooltip` |
| Several values | What fits, then "+N" | `OverflowList` |
| Row switched off | The same cells; the status says so | `Badge` |
| Loading | `isLoading` on the table | `Table` |

## What your app owns

| You own | The DS owns |
| --- | --- |
| Which attributes a table shows, and their order | The cell of each attribute |
| Mapping your data to a status word | The words, their colors and the dot |
| Remembering widths a person has set | `size`, `minSize`, `maxSize` of every attribute |
| A cell the catalog lacks, built by the steps above | Adding it to the catalog once it repeats |

## Related

- [Entity table](./entity-table.md): the table, its row menu and bulk actions.
- [Filtering](./filtering.md): filters use the same attribute names.
- [Attributes outside tables](./attributes-outside-tables.md): the same attributes in rows, cards and page headers, and editing in place.
