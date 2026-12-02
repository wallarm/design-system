# Website Page Formatting Rules

These rules apply when creating or changing any page, theme component or style of the docs
website (`apps/website`). They are the house style of the site: check a page against them before
calling it done. The styles that implement them live in `apps/website/styles/global.css` under
"Running text, site-wide"; change the rule and the CSS together.

## The idea: proximity

What belongs together sits close; what starts a new thought gets air. A heading is always nearer
to the block it introduces than to the block before it. Nothing sticks together, and nothing
floats between two blocks.

## Only our components

Every piece of site UI is a design-system component. Stock Rspress widgets and browser-native
ones are replaced, not restyled, wherever a component of ours exists:

| On the page | Component |
|---|---|
| Header, search | `SiteHeader`, `SearchModal` |
| Left navigation | `NavPanel` parts, `SearchInput`, `Badge` |
| Right outline | `TableOfContents` |
| Buttons, menus | `Button`, `SplitButton`, `DropdownMenu` |
| Tables in Markdown | `Table`, plain: no sorting, resizing or column menu |
| Inline code in text | `InlineCodeSnippet`, size `sm` |
| A list that folds | a ghost `Button`, never `<details>` |

Two exceptions stay Rspress's and wear our look through tokens: code blocks (highlighted at build
time) as `CodeSnippet`, and callouts as `Alert` (note → primary, tip → success, info → info,
warning → warning, danger → destructive).

## Type

- Never bold. Emphasis and headings are Medium (`--font-weight-medium`), in running text too.
- Running text: Geist 14px on a 24px line, `text-primary`.
- Headings: h1 32/40, h2 28/36, h3 20/28, h4 and sub-headings 16/24.
- A paragraph that is one emphasised phrase on its own line (`**Theme**`) is a sub-heading and is
  drawn as one.
- Code in text is 12px mono and never grows the line it sits in.
- Code blocks: mono 12px on a 20px line, colours from the `--color-syntax-*` tokens. Never
  redefine those tokens here.

## Spacing scale

Every vertical distance is on the 4px grid and comes from this scale:

| px | Between |
|---|---|
| 4 | list items |
| 8 | a sub-heading and its block; a paragraph and the list it introduces |
| 12 | an h3 and its block |
| 16 | paragraphs; an h2 and its block; the title and its actions; a heading right under a heading |
| 24 | a figure (code, table, live preview, callout) and the text around it; page actions and the lead |
| 32 | above a sub-heading |
| 40 | above an h3 |
| 64 | above an h2: a new section |

- The block right under a heading gives up its own top margin: the heading's bottom margin is the
  whole distance.
- Components placed in the text carry no outer margin of their own; the scale places them (give
  the root a `data-slot` and add it to the figure rule).

## Live previews

- A live component sits on the dotted artboard (`doc-canvas`): a faint dot every 32px filling the
  frame. A whole-page preview (patterns, templates) fills its frame instead and has no dots.

## Lists

- Bullets are a 4px dot in `text-secondary`, not the stock disc.
- A list that continues a sentence sits 8px under it.

## Layout

- The page hugs the left edge: sidebar from the window edge, then content, then the outline.
  Nothing is centred.
- Sidebar and outline are the same width; the sidebar has the same air on its left and right.
- Hover on a doc heading shows a "Copy link to this section" button after the text, centred on
  the letters. No `#` anchors.
- No "Edit this page".

## Hard nevers

- Never use a bold weight.
- Never ship a stock or native widget where a design-system component exists.
- Never give a block its own ad-hoc margin to fix one page: fix the scale.
- Never let a heading sit closer to the block above it than to the block below.
