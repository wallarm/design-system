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
| Header, search | `SiteHeader`, `Command` |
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
- Measure: a paragraph or a list is never wider than 720px, on a wide page too. Cards, tables,
  code and previews are figures and may run wider; text may not.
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

- A live component sits on the checkered artboard (`doc-canvas`): the faint checkerboard of a
  transparent layer, 12px squares, filling the frame. A whole-page preview (patterns, templates)
  fills its frame instead and has no checkerboard.
- The frame is the story's screen (`doc-story`). A story written for a whole window stays inside
  it: a fixed layer (`Overlay`) covers the frame and not the site, a screen-sized root (`h-screen`,
  `w-screen`) is as wide as the frame and 480px tall, and a story wider than the frame scrolls
  inside it. Never let a preview cover, blur or push the page around it.
- A story that is one table has no frame around it: the table's own outline is the frame, in the
  page and in the preview dialog. Never a line inside a line.
- A whole-page preview is the widest figure of the site. On a window of 1280px or wider it runs
  64px into the column's right padding and stops 16px short of the outline. Its left edge stays on
  the edge of the text: never a ragged left edge.

## Overview cards

Every overview page (`<SectionOverview />`) is built from one card: a white card with a hairline
and smooth corners, the title in Medium (18px), the description cut to two lines. Cards are
compact: as many a row as fit at 240px or wider, four at most, 16px apart. Hover darkens
the hairline and the panel a step. No arrow, no colored border, no shadow. A group of cards has a
24px heading, a step under the page title.

On an overview with a longer story (Patterns, Templates) the cards come first, right under the
line that says what the section is. The reasons and how-to sections follow under one rule.

A card may carry a picture of what the page is about. The picture stands on a gray panel set 8px
in from the card's edge, ruled as a drafting sheet (`.overview-sheet`). A page with nothing to
show has no panel.

- Foundations and Brand show the thing itself in the same outline style
  (`theme/components/overviewSpecimens.tsx`, `BRAND_SCHEMATICS`): outlined swatches for color,
  glyphs for type. Color appears only where color is the subject, and then as one small dot inside
  an outline, never as a filled swatch. Height is a second outline set off behind, never a shadow.
  Letters are drawn large with `Glyphs`: a dashed outline and a light fill, like the door marks of
  the landing page; two samples at most, no guide lines.
- Components show a schematic (`theme/components/overviewSchematics.tsx`).
- Templates show a schematic too (`TEMPLATE_SCHEMATICS`, same file): the whole screen in a frame,
  reduced to its layout. A test fails when a template page has none.
- Patterns show a schematic too (`PATTERN_SCHEMATICS`, same file): the situation the pattern
  answers, a few components together, never a repeat of one component's card. A test fails when
  a pattern page has none.
- Docs (Get started, Guides, AI) are instructions with nothing of their own to show. Every card
  there wears the same mark, a document as a dashed outline with a light fill (`DOC_MARK`, one
  contour, never a library icon: dashes on both edges of an outlined icon are noise), on a low
  panel (88px, not 152):
  a bare card reads as empty, and thirteen different drawings of text would be noise.
- A section is drawn whole or not at all: a row that mixes cards with and without pictures looks
  broken.

### Component schematics

Every page in `docs/components/` has a schematic, keyed by its route (`/components/<page>`). A
test fails when a page has none, so a new component gets its schematic in the same change that
adds its page.

A schematic is a wireframe of the component in its most telling state, not a screenshot of it:

- Draw it from the shared parts in `overviewSchematics.tsx` and `overviewSpecimens.tsx`: `INK` (a
  plate), `FIELD` (an input), `Ln` (a line of text), `PRIMARY` (the one emphasized part), `TINT`,
  `DASHED`, `FRAME` (a window or page), `BTN`, `ICON_BTN`, `DOT`, `Face` (an agent character). Add
  a part only when two schematics need it.
- Outlines and thin lines only. No solid color, no brand orange, no shadows, no gradients.
- Text is lines, never words. Lines come in three tones: `primary` for a title or the emphasized
  part, the default for content, `faint` for hints and placeholders. A single glyph is fine where
  the glyph is the point (a key cap, a separator between date segments).
- One emphasized part a schematic, drawn with `PRIMARY`: the main action, the picked option, the
  open or active item. It says what the component is for.
- Show what makes the component itself: a Select is open with one option picked, a Dialog sits
  over a dimmed page, a Tooltip points at its trigger. If it could be mistaken for a sibling, draw
  the difference.
- Icons come from the design-system icon set, at `xs` or `sm`, in `text-text-secondary`. Never an
  inline SVG.
- Everything is a token class, so the drawing follows the theme. No literal colors.
- It fits the sheet with air around it: at most 216px wide and 124px tall as drawn. The card
  shows it a little smaller (85%), centered.
- It is decoration: the sheet is `aria-hidden`, nothing in it is focusable or interactive, and it
  never imports the real component.

Check a new schematic on `/components/` in the light and the dark theme next to its neighbors: it
should read as one of the set, at the same line weight and scale.

## Component pages

A component page is generated from Storybook metadata and the component's guide
(`<Name>.guide.md` + `<Name>.guide.tsx`, beside the component). Never edit the generated `.mdx`. Guides are
written by the design-system owner (Artem Miskevich) to one skeleton, checked by
`apps/website/scripts/check-guides.ts`; take an existing guide (`Button`, `Calendar`) as the model.
The same guide ships to agents: the metadata generator (`scripts/metadata/parse-guide.ts`) puts it
into `components.json` as `guide`, and the MCP `get_component` serves it (Best practices inline in
the overview, the rest as `guide/<section>`). A Do / Don't instance reaches agents as paste-ready
code, so keep it self-contained in the guide module.

A new component does not need its guide in the same change. Without one the page still builds:
it keeps the plain layout and the generator marks it `wip` in the navigation and on its overview
card. The owner picks it up from there, writes the guide and checks it against the other pages;
the tag goes away on its own once the guide exists. Do not add the page to `PAGE_TAGS` and do not
write a placeholder guide to clear the tag. What the site draws:

- The page opens on the tabs (`theme/components/PageTabs.tsx`): Overview, Properties,
  Accessibility. The tab bar is flush with the page's left edge and no rule follows it. The open
  tab is kept in `?tab=`.
- The Source and Storybook links share a row with the page actions under the title: 16px after
  the button, on the same baseline as its label.
- Overview starts with the component on a tall canvas (320px), then About: what the component
  is, an at-a-glance table and the import line. About sits 40px under the canvas with no rule
  above it.
- Best practices is one hairline frame of rows (`Practice`), each led by a secondary `Badge` in
  code text, lowercase: green `do`, red `don't`. The same rows close the Accessibility tab as
  "Your part".
- A rule that is easier to see than to read is a live pair (`DoDont`): two checkered canvases side
  by side with the real component, and under each a line with a `Check` or `X` icon, "Do." or
  "Don't." in Medium, and a caption. The canvases wear the plain hairline, no colored edge.
  Three pairs a page at most.
- Keys are key caps (`KeyCap`, the `Kbd` component), never bare letters.
- Accessibility always has the same parts in the same order: Keyboard, Focus, Screen readers,
  Your part.
- Related closes the page under the tabs as a row of overview cards.
- "Open as Markdown" lives in the Copy Markdown menu, not under the outline.
- A page without a guide keeps the old plain layout and wears `wip` until its guide is written.

## Pattern and template pages

- The button that opens a preview whole is a ghost `Button` with the icon and the word "Expand",
  never the icon alone.
- A pattern page may carry Do / Don't pairs (`PAGE_VISUALS` in `scripts/generate.ts`), in the look
  of the foundation pairs, on real components, three at most, in front of Examples.
- A page whose subject is easier to see than to describe opens on one of its stories, live,
  under the intro and before the first section (`PAGE_HEROES` in `scripts/generate.ts`). It has no
  code tab; the same story appears again under Examples with its code.
- Every example has a heading of its own (the story's name in plain words), so the page outline
  lists the examples one by one under Examples. Under the heading goes one line from the
  guideline; the story's longer description is not repeated.
- Related is a row of overview cards with their pictures (`theme/components/RelatedCards.tsx`),
  never a list of links. A card shows the reason the guideline gives for the link, else the
  page's own description.

## Page tags

A page can wear one tag (`theme/PageTag.tsx`): a small secondary `Badge`, mono, lowercase.

| Tag | Means | Color | Set |
|---|---|---|---|
| `new` | added in the latest releases | blue | by the generator, from release data |
| `wip` | work in progress, a draft that may change | amber | by the generator for a component page with no guide yet; by hand for the rest: a page in `PAGE_TAGS`, a whole section in `SECTION_TAGS` |
| `old` | archived, kept for reference | slate | by hand, the same two lists |

A page in `REVIEWED` (`theme/PageTag.tsx`) wears no tag though its section does: the owner has
reviewed it.

The tag shows in two places and always in both: beside the page in the left navigation and after
the title on its overview card. No other words, and never uppercase.

## Search icons

In the search (`theme/SectionIcon.tsx`) an icon says where a link leads, not what kind of hit it
is. One icon a section, the same in the list of sections and beside every result from it:

| Section | Icon | Reads as |
|---|---|---|
| Docs (get started, guides, AI) | `BookOpen` | something to read |
| Foundations and Brand | `Layers` | what everything stands on |
| Components | `Shapes` | the single parts |
| Patterns | `Workflow` | parts wired together |
| Templates | `LayoutTemplate` | the whole screen |
| Playground | `Play` | try it live |

A link that leaves the site wears `ArrowUpRight`. A new section gets its own icon here; never a
second icon inside a section.

## Toasts

- A copy button confirms in place, with `Copyable`: its icon turns into a tick and its tooltip
  says "Copied" for a moment. It shows no toast.
- A toast is for an action with no button of its own to confirm it (a menu item, a sent form). The
  default toast of the site is neutral: `type: 'default'`, no icon, no color.
- `type: 'error'` is for a failure the reader has to know about ("Could not copy the link").
- No `success` and no `info` toasts: a green tick for a copied link shouts about nothing.

## Lists

- Bullets are a 4px dot in `text-secondary`, not the stock disc.
- A list that continues a sentence sits 8px under it.

## Layout

- The page hugs the left edge: sidebar from the window edge, then content, then the outline.
  Nothing is centred.
- Sidebar and outline are the same width; the sidebar has the same air on its left and right.
- Hover on a heading that has an anchor shows a ghost "Copy link to this section" button with a
  tooltip, after the text, centred on the letters. A click copies the link and the button shows a
  tick. No `#` anchors. This holds for every page: the
  headings of running text and the group headings of overview pages alike. A new kind of heading
  gets an `id` and the button comes with it.
- The button holds still: it stays while the pointer is on the heading or on the button, scrolls
  with the page, and goes a beat after the pointer has left both. Scrolling never hides it.
- Header tabs (`theme/NavTab.tsx`): the current section wears four thin crop marks in
  `text-secondary`; no fill, no underline, no color. Under the pointer a tab's letters run through
  zeros and ones in Geist Mono and settle left to right in under half a second. The word keeps
  its width, so the tabs beside it never move; reduced motion turns the run off.
- The foot of a page (`theme/PageNeighbors.tsx`): two hairline cards, previous on the left and
  next on the right, a mono lowercase label over the page's name in Medium, an arrow (`ArrowLeft`,
  `ArrowRight`, as on the landing page; not a chevron). No rule above the pair. Hover darkens the hairline and moves the arrow 2px the way the link leads. Never
  the stock Rspress pair.
- No "Edit this page".

## Foundation pages

A foundation page is its guideline (`packages/design-system/src/guidelines/foundations/*.md`,
written for a reader choosing a token and for agents) plus blocks the site adds for the eye
(`scripts/foundationVisuals.ts`). The guideline is never rewritten for the site; a block names
the guideline line it goes in front of. Color is the model:

- Palette (`ColorScales`): a grid, a row a hue and a column a step, on the checkered canvas. A click
  copies the token. The first group shows; the rest fold under a ghost `Button`.
- Roles (`ColorRoles`): one frame a family (surfaces, text, status, borders, states): a live
  example on the canvas, then a row a role with its light and dark chip (20px, a gray
  outline), the class as inline code (a click copies it) and what it is for in primary text. The chip colors are resolved from the token metadata when the
  page is generated, never read from the live theme.
- Do and don't (`ColorPairs`): the same pair as on a component page, three a page at most, for
  the rules that are easier to see than to read.
- Type (`TypeFaces`, `TypeSpecimens`, `TypePairs`): the two faces as large samples on the canvas;
  then the scale as rows, each the real component at its real size, its words saying what the
  style is for, beside it the code to write (inline code, a click copies it) and size over line
  height in mono.
- Space (`SpacingScale`, `SpacingUse`, `SpacingPairs`): the scale as bars at their real size,
  grouped by the guideline's ranges; then the spacing a component owns as a drawing with the
  space tinted (info tint, the label inside the space it measures) over a row a distance.
- Radius and elevation (`RadiusScale`, `ShadowScale`, `SurfaceRecipes`, `RadiusPairs`): the
  steps as tiles on the canvas over rows of class, value and used-by; a surface (our word for a
  material) as a recipe card: the surface on the canvas, its name, what is built this way, its
  classes as inline code.
- Layering (`LayerStack`, `LayerPairs`): the z-order as plates pulled apart with the z-index on
  each, over a row a layer, highest first.
- Focus (`FocusRings`, `FocusPairs`): the ring on real controls, one per ring color, over a row
  a ring.
- Motion (`MotionScale`, `MotionCurves`): replayable bars at the role tokens' real durations and
  static easing plots read from token metadata. Reduced motion replaces bar movement with a fade.
- Icons (`IconSizes`): the sizes side by side, the real icon at each. The page is written by
  hand; a test holds the sizes to the tokens.
- Code (`CodeForms`, `ColorRoles` with the `syntax` and `lines` examples, `CodePairs`): the page
  has no guideline; `scripts/codePage.ts` writes it. The four ways code appears as one example
  over a row a component; the syntax colors and the line colors on the real `CodeSnippet`, over
  a row a role with its light and dark chip. A test holds the rows to the tokens.
- Tokens is the index: a lead, a link under each group to the page that explains it, names and
  values as inline code, a 20px swatch with a gray outline.
- The pairs of every foundation page share one markup (`FoundationPairs`).
- A block's heading never repeats a heading of the guideline: the anchors would collide.

## Whole-screen states

A state that replaces the page (`theme/UtilityPages.tsx`) is the design system's `UtilityPage`,
filling the whole screen: no site header, sidebar or footer around it.

| State | When | Way out |
|---|---|---|
| `404` Page not found. | a wrong address | "Take me home" |
| `Error` Something broke. | a page failed to render | "Reload page", then "Take me home" |
| `Offline` No connection. | a page failed to load with no connection | "Try again" |

"Take me home" is a plain link to the landing page, a full page load. A new state is added here
and in that file, with the copy rules of the `UtilityPage` guide.

## Hard nevers

- Never let running text stretch to the width of a wide page: the measure is 720px.
- Never use a bold weight.
- Never ship a stock or native widget where a design-system component exists.
- Never give a block its own ad-hoc margin to fix one page: fix the scale.
- Never let a heading sit closer to the block above it than to the block below.
- Never use a success or info toast: a confirmation is a neutral toast.
- Never add a component page without its card schematic, and never draw one with solid color.
