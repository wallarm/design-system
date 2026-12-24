---
title: Running text
description: Use when styling bare HTML from Markdown, a CMS or a changelog with readable typography and spacing.
components: [Text, Heading, Code, Link, Table, InlineCodeSnippet]
keywords: [typeset, prose, running text, markdown, article, compact, HTML]
order: 31
---

# Running text

Use `typeset` on a container of bare HTML. It gives headings, paragraphs, lists, quotes, code and tables a shared reading rhythm. For JSX you author yourself, use `Text`, `Heading`, `Link` and the other components.

## What you use

| Need | Use |
| --- | --- |
| An article of plain HTML | `typeset` |
| Compact reading rhythm | `typeset typeset-compact` |
| A wide table | `typeset-scroll scroll-fade-x` on a named, focusable wrapper |
| Custom content without article styles | `data-not-typeset` |

## Rules

- Put `typeset` on the article container. Add `typeset-compact` for a narrow column: smaller headings and tighter gaps, with the same body type.
- Components carrying `data-slot` keep their own styling. A direct component child still receives the article's figure gap. A nested container with both `data-slot` and `typeset` styles its own text.
- Add `data-not-typeset` to exclude an element and its subtree. Classes on individual elements, such as `mt-0`, override the defaults.
- Keep native headings, lists and table elements. Choose heading levels for the document hierarchy, not their appearance. Links remain underlined.
- Wrap a wide table in `typeset-scroll scroll-fade-x`. Give that wrapper `tabIndex={0}`, `role='region'` and a meaningful `aria-label` so keyboard users can scroll it. The fade comes from the shared scrolling utility.
- Never render untrusted HTML without sanitizing it first. Typography does not make content safe.
- Keep component mappings for rich code, tables and interactive content. These utilities are a fallback for plain markup.

## Examples

```tsx
<article className='typeset'>
  <h1>Traffic summary</h1>
  <p>Requests increased after the deployment.</p>
  <ul><li>Review affected endpoints.</li></ul>
</article>
```

```tsx
<article className='typeset typeset-compact'>
  <h2>Endpoint inventory</h2>
  <div className='typeset-scroll scroll-fade-x' tabIndex={0} role='region' aria-label='Endpoint inventory'>
    <table>{/* Semantic table markup */}</table>
  </div>
</article>
```

## Reference

Body text is 14/24. The default measure is 720px for paragraphs, lists, definition lists and quotes; compact removes this limit. The root does not constrain tables or components.

Set `--typeset-measure`, `--typeset-gap`, `--typeset-gap-figure`, `--typeset-gap-item`, `--typeset-gap-h2`, `--typeset-gap-h3`, `--typeset-gap-h4` or `--typeset-gap-rule` with arbitrary-property classes when a layout needs a different rhythm. Heading variables `--typeset-h1-size`, `--typeset-h1-leading` and `--typeset-h1-tracking` also exist for h2 and h3. Use the theme's size, spacing and tracking tokens.

See [Typography](./typography.md) for component sizing and [Focus](./focus.md) for keyboard feedback.
