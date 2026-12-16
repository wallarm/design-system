---
title: Attributes outside tables
description: Use when an attribute leaves the table and shows as an Attribute row in a drawer or on a page, in a card or in a page header, or when its value is edited in place.
components: [Attribute, AttributeLabel, AttributeValue, InlineEdit, InlineEditPreview, InlineEditPreviewValue, InlineEditPreviewIcon, InlineEditControl, InlineEditError, InlineEditInput, InlineEditNumber, InlineEditTextarea, InlineEditSelect, SelectButton, SelectInput, SelectPositioner, SelectContent, SelectOption, SelectOptionText, SelectOptionIndicator, Card, CardHeader, CardTitle, CardContent, Page, PageHeader, PageHeaderGroup, PageTitle, PageActions, Table, Badge, Tag, Avatar, AvatarFallback, AvatarContent, AvatarName, Link, Code, InlineCodeSnippet, Ip, IpAddress, IpCountry, FormatDateTime, FormatNumber, OverflowList, Heading, Separator, HStack, VStack, Button, Text, Switch]
keywords: [attribute, attribute row, key value, label value, details, properties, detail page, drawer, card, card facts, page header, meta line, inline edit, edit in place, editor, which editor, read-only, exact value, one attribute one look, outside a table]
order: 22
---

# Attributes outside tables

One attribute, one look, in every place. The component comes from the catalog; the place decides only where the label sits, how much room the value gets and whether it can be edited.

## When to use

| Need | Use | Not |
| --- | --- | --- |
| The facts of one object, in a drawer or on a page | `Attribute` rows | A two-column `Table`, a `Card` per fact |
| A value corrected on the spot | `InlineEdit` inside `AttributeValue` | An Edit button that opens a form for one field |
| A few objects compared side by side | A `Card` each: name, status, up to four facts | Every attribute on the card |
| The top of an object's page | `PageTitle` and one line of values | Labeled rows in the header |
| The same attribute over many objects | [Attribute display](./attribute-display.md) | This pattern |

## Rules

**What stays and what changes**

| Place | Label | Value | Long value | No value |
| --- | --- | --- | --- | --- |
| Table cell | The column header | The catalog cell | One line, truncated | `'—'` |
| `Attribute` row | `AttributeLabel` | The exact form | Wraps; a list folds into "+N" | `isEmpty` |
| Card | `AttributeLabel` above | The short form, as in a cell | One line, truncated | `isEmpty` |
| Page header | None | Values that explain themselves | Never | Left out |

- Take the component from the catalog: `get_attribute_display` returns the cell, the look outside a table and the editor.
- The exact form, where there is room: the moment (`format='datetime' layout='inline'`) for "3 days ago", the full number (`notation='standard'`) for "59.6k", `InlineCodeSnippet size='md'` for an ID, a host or a path.
- Status and severity are the same badges in every place. **Never** a bigger or a solid badge to fill the room.
- The object's own name is the title or plain text. The name of another object is a `Link`.
- A person is `Avatar size='sm'` with `AvatarName` in every place.
- Text is 14px. A plain string takes the size of its container: outside a `Drawer` or a `Card`, wrap it in `Text size='sm'`.

**Attribute rows**

- Order: state (status, severity), people, what it applies to, identifiers, numbers, dates.
- More than eight rows: split into groups under a `Heading`, with a `Separator` between.
- **Never** hide a row because it is empty: `isEmpty` keeps every object the same shape.
- One label width a panel. Layout and spacing: [Detail drawer](./detail-drawer.md).

**Edit in place**

| The value is | Editor |
| --- | --- |
| A name, an email, a host, a path | `InlineEditInput` |
| A description | `InlineEditTextarea`, preview with `lineClamp` |
| One of a set: owner, type, a status a person sets | `InlineEditSelect` |
| Several of a set: roles, groups, tags | `InlineEditSelect multiple` |
| A number a person sets: a limit, a threshold | `InlineEditNumber` |
| A day, a moment | `InlineEditDate`, `InlineEditDateTime` |
| On or off | `Switch`, with no `InlineEdit` around it |

- The preview looks like the read-only value: tags stay tags, a person keeps the avatar.
- What the system sets has no editor: IDs, addresses, counts, "last seen", "created by".
- A change with consequences (a role, a status that stops protection) asks first: `onBeforeValueCommit` and a `Dialog`.
- Return the promise from `onValueCommit` and add `InlineEditError` where a save can fail.
- **Never** edit in place in a table cell or on a card. Open the object.

**Cards**

- `CardTitle` is the name; the status badge sits on the right of `CardHeader`.
- At most four facts, as vertical `Attribute`s in a two-column grid, in the short form.
- Every card of a grid shows the same facts in the same order.

**Page header**

- `PageTitle`, then one line: severity, status, then up to three facts in `Text size='sm' color='secondary'`, joined by " · ".
- A value there needs no label; one that does goes to the rows below.
- Actions go in `PageActions`, never in the line of values.

## Examples

One rule in four places: a table cell, attribute rows, a card and a page header.

```story
Places
```

The facts of one object as rows: grouped, in the exact form, an empty one kept.

```story
Rows
```

Editing in place: text, several lines, one of a set, several of a set, a number; system values stay read-only.

```story
EditInPlace
```

Cards of one grid: the same facts in the same order.

```story
Cards
```

A page header: the name and one line of values.

```story
Header
```

## States

| State | Show | Example component |
| --- | --- | --- |
| No value in a row or a card | `isEmpty`: an em dash | `Attribute` |
| No value in a header | Nothing | `PageHeader` |
| Loading | `loading` on each row | `Attribute` |
| Saving, saved, failed | The editor's own states | `InlineEdit` |
| Not editable for this person | The plain value, no pencil | `AttributeValue` |

## What your app owns

| You own | The DS owns |
| --- | --- |
| Which facts a drawer, a card or a header shows | The look of each value |
| Who may edit a value, and the save | The editor of each kind of value |
| The confirmation before a risky change | Preview, saving and error states |

## Related

- [Attribute display](./attribute-display.md): the same attributes in a table, and the catalog.
- [Detail drawer](./detail-drawer.md): the panel that holds the rows.
- [Create and edit forms](./create-edit-forms.md): several values changed together.
