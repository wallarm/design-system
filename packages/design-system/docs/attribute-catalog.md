# Attribute catalog: when to add a cell

The catalog (`src/guidelines/attributes.json`) holds one look for each attribute: its table cell,
its widths, its look outside a table and its editor. It feeds the Catalog story, the docs site and
the `get_attribute_display` tool. This page says when a new cell joins it and how to ask for one.
The owner of the catalog is the design-system owner.

## The flow

1. A new column goes down the "Not in the catalog" steps of the
   [Attribute display](../src/guidelines/patterns/attribute-display.md) pattern. Most stop there:
   it is an existing cell under a new name. Add the name to that cell's `aliases` and nothing else.
2. A new cell may be due when one of these is true:
   - the steps end in plain text, and people have to compare or scan the values down the column;
   - one value takes two components put together (an icon and text, a value and a caption);
   - the value asks for a color, an icon or a format the catalog lacks.
3. Once is an exception. Build the cell by the steps on that screen and note it.
4. The second screen or the second team makes it a candidate. File a ticket with the template
   below.
5. The owner decides. An accepted cell is one entry in `attributes.json` plus a column in the
   Catalog story (`attribute-display.stories.tsx`); a test holds the two together. The site and
   the MCP tool pick it up from the build.
6. A cell no screen has used for six months leaves the catalog.

## What a candidate needs

- A name, and the words the column goes by in the product (aliases).
- A cell built from public design-system components only.
- Three widths (min, recommended, max) and how the column grows: fixed, by content or growing.
- How it looks with a long value, with several values and with none.
- How it looks outside a table (an `Attribute` row, a card), when that differs from the cell.
- Its editor for editing in place, or "never edited in place".
- The calm-table check: it adds no third colored column and no second link to a row.

## Ticket template

Project WDS. Title: `Attribute catalog — <name>`.

```
<one line: what the attribute is and why the existing cells do not fit>

Where it appears
- <screen 1>: <link>
- <screen 2>: <link>

Closest existing cell
- <catalog id>, and what it lacks

Proposed cell
- Component: <components and props>
- Widths: <min> · <recommended> · <max>, <fixed | by content | grows>
- Long value: <one line, truncated | ...>
- Several values: <OverflowList | holds one value>
- No value: <em dash | a muted word | always set>
- Outside a table: <same component | the exact form>
- Edited in place: <editor | never>

Links
- Figma: <url>
```

Leave a line as "to define" when it is not known yet. A request with one screen is not a
candidate: build the cell by the steps and come back when it repeats.
