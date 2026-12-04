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
 * `BROWSER_SCENARIOS`. `fields` and `rest`: not ported yet (phase 4, Tasks 13 and 14).
 */
export const SCENARIO_EXEMPTIONS: Record<string, { title: string; why: 'browser' | string }[]> = {
  Accordion: [{ title: '*', why: 'rest' }],
  Avatar: [{ title: '*', why: 'rest' }],
  Calendar: [{ title: '*', why: 'fields' }],
  Checkbox: [{ title: '*', why: 'fields' }],
  DateInput: [{ title: '*', why: 'fields' }],
  DateRangeInput: [{ title: '*', why: 'fields' }],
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
  FileUpload: [{ title: '*', why: 'rest' }],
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
  ImageCropper: [{ title: '*', why: 'rest' }],
  Input: [{ title: '*', why: 'fields' }],
  InputOTP: [{ title: '*', why: 'fields' }],
  NumberInput: [{ title: '*', why: 'fields' }],
  Pagination: [{ title: '*', why: 'rest' }],
  RadioGroup: [{ title: '*', why: 'fields' }],
  SegmentedControl: [{ title: '*', why: 'rest' }],
  SegmentedTabs: [{ title: '*', why: 'rest' }],
  Slider: [{ title: '*', why: 'fields' }],
  Stepper: [{ title: '*', why: 'rest' }],
  Switch: [{ title: '*', why: 'fields' }],
  Tabs: [{ title: '*', why: 'rest' }],
  Textarea: [{ title: '*', why: 'fields' }],
  TimeInput: [{ title: '*', why: 'fields' }],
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
  TreeView: [{ title: '*', why: 'rest' }],
};
