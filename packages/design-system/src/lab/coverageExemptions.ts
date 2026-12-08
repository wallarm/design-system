// Coverage-matrix exemptions (X-02 part 2), keyed by lab folder name. Shrink-only:
// coverage.test.ts fails on an entry the twin no longer needs.

export type CoverageCheck = 'look' | 'story' | 'analytics' | 'testid';

export const TWIN_EXEMPTIONS: Record<string, { check: CoverageCheck; why: string }[]> = {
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

/**
 * The DS e2e scenarios with no test of the same title in the twin's `*.scenarios.test.tsx`, by
 * title (`*` matches any text). `browser`: it needs layout, so `lab:a11y` runs it from
 * `BROWSER_SCENARIOS`.
 */
const NO_POPUP_EDITORS =
  'the lab InlineEdit has no select, date or time editor yet: they wait for the datePicker primitive and an InlineEditSelect on the lab Select';

export const SCENARIO_EXEMPTIONS: Record<string, { title: string; why: 'browser' | string }[]> = {
  Avatar: [
    { title: 'Should show the picked photo when a file is chosen', why: 'browser' },
    { title: 'Should return to the fallback when remove button is clicked', why: 'browser' },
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
  ],
  DropdownMenu: [
    {
      title: 'Should allow selecting text in the context-trigger area with a mouse',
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
  InlineEdit: [
    { title: 'Should commit a select pick when the dropdown closes', why: NO_POPUP_EDITORS },
    { title: 'Should commit a date pick when the calendar closes', why: NO_POPUP_EDITORS },
    { title: 'Should commit a time edit when the date-time popover closes', why: NO_POPUP_EDITORS },
    {
      title: 'Should keep the time when a day is picked from the date-time grid',
      why: NO_POPUP_EDITORS,
    },
    { title: 'Should commit a time edit on blur', why: NO_POPUP_EDITORS },
    {
      title: 'Should park a declined select in edit mode and ask again on reclose',
      why: NO_POPUP_EDITORS,
    },
  ],
  OverflowList: [{ title: 'Should open over the row when placement is cover', why: 'browser' }],
  Slider: [{ title: 'Should jump the nearest thumb when a tick label is clicked', why: 'browser' }],
  Stepper: [{ title: 'Should not show focus ring via mouse click', why: 'browser' }],
  Toast: [
    {
      title: 'Should stack the toast above open drawer and nested dialog overlays',
      why: 'browser',
    },
  ],
  Tooltip: [
    {
      title: 'Should stack the tooltip above a nested dialog when hovered inside it',
      why: 'browser',
    },
  ],
};
