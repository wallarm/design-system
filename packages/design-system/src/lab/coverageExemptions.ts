// Coverage-matrix exemptions (X-02 part 2), keyed by lab folder name. Shrink-only:
// coverage.test.ts fails on an entry the twin no longer needs.

export type CoverageCheck = 'look' | 'story' | 'analytics' | 'testid' | 'e2e';

export const TWIN_EXEMPTIONS: Record<string, { check: CoverageCheck; why: string }[]> = {
  Accordion: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Avatar: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Calendar: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Canvas: [
    { check: 'look', why: 'a new widget with no DS counterpart, so no DS story to compare' },
    {
      check: 'analytics',
      why: 'no data-analytics-id test yet; nodes and edges are data, not consumer elements',
    },
    { check: 'e2e', why: 'L3-06, phase 4' },
  ],
  Checkbox: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  DateInput: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  DateRangeInput: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Dialog: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Drawer: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  DropdownMenu: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Field: [
    {
      check: 'analytics',
      why: 'no data-analytics-id test yet; the control inside the Field carries the consumer attributes',
    },
    { check: 'e2e', why: 'L3-06, phase 4' },
  ],
  FileUpload: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  FormatDateTime: [
    { check: 'analytics', why: 'renders text, not an interactive target' },
    { check: 'e2e', why: 'L3-06, phase 4' },
  ],
  HoverCard: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  ImageCropper: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Input: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  InputOTP: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Listbox: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  NumberInput: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  OverflowTooltip: [
    {
      check: 'story',
      why: 'shown inside the FileUpload and Avatar stories; no story of its own yet (DS has one)',
    },
    { check: 'look', why: 'no lab story to compare with the DS story yet' },
    {
      check: 'analytics',
      why: 'no data-analytics-id test yet; the trigger is the consumer child, which carries its own attributes',
    },
    { check: 'e2e', why: 'L3-06, phase 4' },
  ],
  Pagination: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  PasswordInput: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Popover: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Progress: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  RadioGroup: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  ScrollArea: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  SearchModal: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  SegmentedControl: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  SegmentedTabs: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Select: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Slider: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Stepper: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Switch: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Tabs: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Textarea: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  TimeInput: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Toast: [
    {
      check: 'analytics',
      why: 'no data-analytics-id test yet; the Close button is a closed target (Toast/ANALYTICS_GAPS.md)',
    },
    { check: 'e2e', why: 'L3-06, phase 4' },
  ],
  ToggleGroup: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Toolbar: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Tooltip: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  Tour: [{ check: 'e2e', why: 'L3-06, phase 4' }],
  TreeView: [{ check: 'e2e', why: 'L3-06, phase 4' }],
};
