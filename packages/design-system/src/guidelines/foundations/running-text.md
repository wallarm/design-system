---
title: Running text
description: Use when styling bare HTML from Markdown, a CMS or a changelog with Prose for readable typography and spacing.
components: [Prose, Text, Heading, Code, Link, Table, InlineCodeSnippet]
keywords: [prose, running text, markdown, article, compact, HTML]
order: 31
---

# Running text

Wrap markup you cannot put classes on, such as rendered Markdown or CMS HTML, in `Prose`. Headings, paragraphs, lists, quotes, code and tables inside get a shared reading rhythm by element. For JSX you author yourself, use `Text`, `Heading`, `Link` and the other components.

## What you use

| Need | Use |
| --- | --- |
| An article of plain HTML | `Prose` |
| Compact reading rhythm | `<Prose size='compact'>` |
| Another root element | `<Prose asChild>` around it |
| A wide table | `ProseScroll` with an `aria-label` |
| Custom content without article styles | `data-not-prose` |

## Rules

- Wrap the content once. Use `size='compact'` for a narrow column: smaller headings and tighter gaps, with the same body type.
- `Prose` renders a `div`. Use `asChild` to put the styles on your own `article` or `section`.
- Design-system components inside keep their own styling. A direct component child still receives the figure gap. A nested `Prose` styles its own text.
- Add `data-not-prose` to exclude an element and its subtree. Classes on individual elements, such as `mt-0`, override the defaults.
- Keep native headings, lists and table elements. Choose heading levels for the document hierarchy, not their appearance. Links remain underlined.
- Wrap a wide table in `ProseScroll`. It is a focusable region with an edge fade, so keyboard users can scroll it; give it a meaningful `aria-label`.
- Never render untrusted HTML without sanitizing it first. Typography does not make content safe.
- Keep component mappings for rich code, tables and interactive content. `Prose` is a fallback for plain markup.

## Examples

```tsx
import { Prose } from '@wallarm-org/design-system/Prose';

<Prose>
  <h1>Traffic summary</h1>
  <p>Requests increased after the deployment.</p>
  <ul><li>Review affected endpoints.</li></ul>
</Prose>
```

```tsx
<Prose asChild size='compact'>
  <article>
    <h2>Endpoint inventory</h2>
    <ProseScroll aria-label='Endpoint inventory'>
      <table>{/* Semantic table markup */}</table>
    </ProseScroll>
  </article>
</Prose>
```

## Reference

Body text is 14/24. The default measure is 720px for paragraphs, lists, definition lists and quotes; compact removes this limit. `Prose` does not constrain tables or components.

Set `--prose-measure`, `--prose-gap`, `--prose-gap-figure`, `--prose-gap-item`, `--prose-gap-h2`, `--prose-gap-h3`, `--prose-gap-h4` or `--prose-gap-rule` with arbitrary-property classes when a layout needs a different rhythm. Heading variables `--prose-h1-size`, `--prose-h1-leading` and `--prose-h1-tracking` also exist for h2 and h3. Use the theme's size, spacing and tracking tokens.

See [Typography](./typography.md) for component sizing and [Focus](./focus.md) for keyboard feedback.
