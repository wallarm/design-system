// Coverage-matrix exemptions (X-02 part 2), keyed by twin (its path under components/). Shrink-only:
// coverage.test.ts fails on an entry the twin no longer needs.

export type CoverageCheck = 'look' | 'story' | 'analytics' | 'testid';

export const TWIN_EXEMPTIONS: Record<string, { check: CoverageCheck; why: string }[]> = {
  AgentLookBuilder: [
    {
      check: 'analytics',
      why: 'a kit of data and functions with no DOM of its own; the picker is story code on the lab Select and Button, which carry their own analytics tests',
    },
  ],
  Canvas: [
    { check: 'look', why: 'a new widget with no DS counterpart, so no DS story to compare' },
    {
      check: 'analytics',
      why: 'no data-analytics-id test yet; nodes and edges are data, not consumer elements',
    },
  ],
  Field: [
    {
      check: 'analytics',
      why: 'no data-analytics-id test yet; the control inside the Field carries the consumer attributes',
    },
  ],
  FormatDateTime: [{ check: 'analytics', why: 'renders text, not an interactive target' }],
  Loader: [
    {
      check: 'analytics',
      why: 'not interactive, and the DS Loader takes no consumer attributes (only type, size, color, background, data-testid)',
    },
  ],
  OverflowTooltip: [
    {
      check: 'analytics',
      why: 'no data-analytics-id test yet; the trigger is the consumer child, which carries its own attributes',
    },
  ],
  Toast: [
    {
      check: 'analytics',
      why: 'no data-analytics-id test yet; the Close button is a closed target (Toast/ANALYTICS_GAPS.md)',
    },
  ],
};

const PENDING = 'pending twin: the lab component predates the DS one and is not rebuilt on it yet';

/**
 * The DS e2e scenarios with no test of the same title in the twin's `*.scenarios.test.tsx`, by
 * title (`*` matches any text). `browser`: it needs layout, so `lab:a11y` runs it from
 * `BROWSER_SCENARIOS`.
 */
export const SCENARIO_EXEMPTIONS: Record<string, { title: string; why: string }[]> = {
  AgentAvatar: [
    { title: 'Should request no animation frames when static via the Team story', why: 'browser' },
    { title: 'Should stop requesting frames when reduced motion is switched on', why: 'browser' },
    { title: 'Should measure the cold bake of 16 cards via the Team story', why: 'browser' },
    {
      title: 'Should measure the frame rate of 15 live agents via the Many On Screen story',
      why: 'browser',
    },
  ],
  AgentGlyph: [
    {
      title: 'Should center each body on its row within 0.13 px via optical alignment',
      why: 'browser',
    },
  ],
  AppShell: [
    {
      title: 'Should animate the aside in and narrow the remote when the toggle opens it',
      why: 'browser',
    },
    {
      title: 'Should animate the aside out and release its space when the toggle closes it',
      why: 'browser',
    },
    { title: 'Should fit the track to the panel when its width is customised', why: 'browser' },
    {
      title: 'Should be toggled without animation via the reduced-motion preference',
      why: 'browser',
    },
  ],
  Avatar: [
    { title: 'Should show the picked photo when a file is chosen', why: 'browser' },
    { title: 'Should return to the fallback when remove button is clicked', why: 'browser' },
  ],
  Breadcrumbs: [
    {
      title: 'Should list the folded levels in a menu when the ellipsis is clicked',
      why: 'browser',
    },
    { title: 'Should fold and unfold the trail when the window is resized', why: 'browser' },
    { title: 'Should keep its height when folded in a page column', why: 'browser' },
    { title: 'Should unfold beside a growing neighbour when the row has room', why: 'browser' },
    { title: 'Should fold when centred in a column narrower than the trail', why: 'browser' },
  ],
  CodeEditor: [
    { title: 'Should reveal the whole document when show more is clicked', why: 'browser' },
    { title: 'Should remain unfocused without a caret when read-only', why: 'browser' },
  ],
  Conversation: [
    { title: 'Should stay pinned when the answer streams', why: 'browser' },
    { title: 'Should follow the stream without jerks or a scroll button flash', why: 'browser' },
    {
      title: 'Should follow a chunk taller than the threshold without a scroll button flash',
      why: 'browser',
    },
    {
      title: 'Should glide back via the scroll button while the answer still streams',
      why: 'browser',
    },
  ],
  Dialog: [
    { title: 'Should not push the dialog back when a drawer opens inside it', why: 'browser' },
    {
      title: 'Should stack the select dropdown above a nested dialog when opened inside it',
      why: 'browser',
    },
    {
      title: 'Should stack the dropdown menu above a nested dialog when opened inside it',
      why: 'browser',
    },
    {
      title: 'Should stack the calendar above a nested dialog when opened inside it',
      why: 'browser',
    },
  ],
  Drawer: [
    { title: 'Should not push the drawer back when a dialog opens inside it', why: 'browser' },
    {
      title: 'Should stack the select dropdown above a nested drawer when opened inside it',
      why: 'browser',
    },
    {
      title: 'Should stack the dropdown menu above a nested drawer when opened inside it',
      why: 'browser',
    },
    { title: 'Should reflow the OverflowList when the drawer is resized wider', why: 'browser' },
    { title: 'Should truncate a long value when it is wider than the drawer body', why: 'browser' },
    { title: 'Should be closed without scrolling the page via the close button', why: 'browser' },
    { title: 'Should move the edge fade when the body scrolls to the end', why: 'browser' },
  ],
  DropdownMenu: [
    {
      title: 'Should allow selecting text in the context-trigger area with a mouse',
      why: 'browser',
    },
    {
      title: 'Should be fully visible via keyboard navigation to the last command',
      why: 'browser',
    },
  ],
  HoverCard: [
    {
      title: 'Should stack title tooltip above the card when long title is hovered',
      why: 'browser',
    },
    { title: 'Should stay open when pointer moves onto a tooltip inside the card', why: 'browser' },
    { title: 'Should show no name tooltip when truncated table name is hovered', why: 'browser' },
    {
      title: 'Should replace trigger tooltip with card when trigger with tooltip is hovered',
      why: 'browser',
    },
  ],
  ImageCropper: [
    {
      title: 'Should export the centered landscape crop at exact dimensions without stretching',
      why: 'browser',
    },
    { title: 'Should export the moved region when the image is dragged', why: 'browser' },
    {
      title:
        'Should export the zoomed region without empty margins when dragged past the image edge',
      why: 'browser',
    },
    {
      title: 'Should reset transforms and preserve portrait proportions when the source changes',
      why: 'browser',
    },
    { title: 'Should upscale a crop to the requested output dimensions', why: 'browser' },
    { title: 'Should export a rectangular file with the requested aspect ratio', why: 'browser' },
    { title: 'Should recover from an unreadable file and crop a new local image', why: 'browser' },
    { title: 'Should keep the output aspect ratio when the viewport shrinks', why: 'browser' },
    { title: 'Should focus the crop on click and move the image with arrow keys', why: 'browser' },
    {
      title: 'Should announce the changed image position when panned with the keyboard',
      why: 'browser',
    },
    { title: 'Should synchronize controlled zoom with keyboard input', why: 'browser' },
    {
      title: 'Should preserve the controlled zoom and position when the consumer rejects changes',
      why: 'browser',
    },
  ],
  NotificationCenter: [
    { title: 'Should keep the header in place when the list scrolls', why: 'browser' },
  ],
  NumericBadge: [
    { title: 'Should show hover feedback when the pointer enters each appearance', why: 'browser' },
    { title: 'Should show a ring when a clickable badge is pressed', why: 'browser' },
    { title: 'Should be focusable with a visible ring via Tab key', why: 'browser' },
  ],
  OverflowList: [{ title: 'Should open over the row when placement is cover', why: 'browser' }],
  Select: [
    { title: 'Should be fully visible via keyboard navigation to the last option', why: 'browser' },
    {
      title: 'Should size the menu to at least the trigger width when the trigger is wide',
      why: 'browser',
    },
    { title: 'Should keep the 240px floor when className restores it', why: 'browser' },
  ],
  Slider: [{ title: 'Should jump the nearest thumb when a tick label is clicked', why: 'browser' }],
  Stepper: [{ title: 'Should not show focus ring via mouse click', why: 'browser' }],
  TableOfContents: [
    {
      title: 'Should scroll to the section and activate it when an item is clicked',
      why: 'browser',
    },
    { title: 'Should activate the section when the content is scrolled', why: 'browser' },
    { title: 'Should drive segmented tabs when the content is scrolled', why: 'browser' },
  ],
  Tag: [{ title: 'Should allow selecting tag text with a mouse', why: 'browser' }],
  Toast: [
    {
      title: 'Should stack the toast above open drawer and nested dialog overlays',
      why: 'browser',
    },
  ],
  // The lab ToggleGroup and Toolbar are lab components older than the DS ones main added (#723),
  // with their own API and look; they are pending twins (coverage.test.ts PENDING_TWINS).
  ToggleGroup: [
    { title: 'Should toggle independently when clicked', why: PENDING },
    { title: 'Should show a tooltip when an icon is hovered', why: PENDING },
    { title: 'Should be navigable via arrow and Space keys', why: PENDING },
  ],
  Toolbar: [
    { title: 'Should wrap arrows and remember the last focused item on reentry', why: PENDING },
    { title: 'Should skip a disabled button', why: PENDING },
    { title: 'Should return focus when the menu closes', why: PENDING },
    { title: 'Should expose a named toolbar with one tab stop', why: PENDING },
  ],
  Tooltip: [
    {
      title: 'Should stack the tooltip above a nested dialog when hovered inside it',
      why: 'browser',
    },
  ],
};
