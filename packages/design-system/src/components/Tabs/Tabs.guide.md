---
examples: [Variants, Sizes, Icons, Badge, Scrollable, Disabled, WithLineActions, Controlled]
---

## About

Tabs splits a page or a panel into a few sections of equal rank and shows one at a time: Overview, Activity, Settings. The user switches sections and stays in the same place. Tabs holds the panels itself, which is what sets it apart from `SegmentedControl`.

The underlined bar is the main division of a page. For a second level under it, or for views of one list, the pill-shaped `SegmentedTabs` is the sibling to use.

| Option | What it gives |
| --- | --- |
| `variant` | `default` with a brand underline, or `grayscale` for a quieter bar |
| `size` | `medium` (default) or `small` for a dense panel |
| `value`, `onChange` | The open tab held by the app, for example in the URL |
| `lazyMount`, `unmountOnExit` | On by default: a panel is rendered only while its tab is open |
| A long row of tabs | Scrolls sideways through `Scroller`, with edge fades and arrow buttons. It never wraps. |

## Anatomy

| Element | Description |
| --- | --- |
| `TabsList` | Required. The bar with the bottom line and the moving underline. |
| `TabsTrigger` | Required. One tab. Its `value` pairs it with a panel. |
| `TabsContent` | Required. The panel shown while the tab with the same `value` is open. |
| `TabsLineActions` | Optional. Actions on the right end of the bar, for the whole section. |
| `TabsButton` | Optional. A button in the bar that is not a tab, such as a "More" menu. |
| `TabsSeparator` | Optional. A divider between groups in the bar. |

## Best practices

- Do: Use for two to six sections of equal rank that the user moves between without leaving the page.
- Do: Give every `TabsTrigger` a `TabsContent` with the same `value`. Tabs shows and hides the panels.
- Do: Keep the open tab in the URL when the page can be shared or reloaded.
- Don't: Use to switch how the same content looks, such as table and cards. Use `SegmentedControl` instead: it holds no panel.
- Don't: Use for views of one list (All, Active, Blocked) or for a second level of tabs. Use `SegmentedTabs` instead.
- Don't: Use for sections the user wants open at the same time. Use `Accordion` instead.
- Don't: Use for steps that go in order. Use `Stepper` instead.

### A second level wears pills

Two underlined bars, one under the other, read as one confused bar.

```dodont
do: PillsUnderTabs | Underline tabs for the page, pills for the level under them.
dont: TabsUnderTabs | Two underlined bars: it is not clear which one is the main division.
```

## Content

- One or two words, sentence case, nouns: "Overview", "API sessions".
- Name the section, not the action. A tab never says "View" or "Open".

## Accessibility

Tabs follows the standard tab pattern: a tab list, tabs and panels tied to each other, with arrow keys between the tabs.

The underline slides between tabs, and each newly shown panel fades in without an exit animation. The fade also applies when `unmountOnExit` is `false` and a hidden panel is shown again. Reduced motion makes both changes immediate.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus through the tabs, then into the open panel |
| [[←]] [[→]] | Move to the previous or the next tab and open it, wrapping at the ends |
| [[Home]] [[End]] | Go to the first or the last tab and open it |
| [[Enter]] or [[Space]] | Opens the tab in focus |

### Focus

- Keyboard focus draws a 3px ring around the tab.
- A disabled tab is skipped by [[Tab]] and by the arrows.
- A focused or selected tab outside the visible part of a scrolled bar is brought into view, including the initial selection.

### Screen readers

- The bar is a tab list, each trigger a tab with its selected state, each panel a tab panel named by its tab.
- The label of the tab is its accessible name.

### Your part

- Do: Give an icon-only tab an `aria-label`.
- Do: Keep a disabled tab only when the section exists and is not available now, and say why nearby.
- Don't: Use a tab as a link to another page. A tab opens its own panel.

## Related

- `SegmentedTabs`: pill tabs for views of one list or a second level.
- `SegmentedControl`: a switch that holds no panel.
- `Accordion`: sections that can be open together.
- `Stepper`: sections that are steps in order.
