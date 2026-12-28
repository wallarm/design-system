// What a primitive is excused from in the coverage matrix (R309), each with a
// one-line reason. Shrink-only: `coverage.test.ts` fails an exemption the
// primitive no longer needs. Keyed by the `.` export name.

type Check = 'pattern' | 'server' | 'direction' | 'agent';

/** Whether `name` is excused from `check`. */
export const exempt = (name: string, check: Check) =>
  (PRIMITIVE_EXEMPTIONS[name] ?? []).some(entry => entry.check === check);

const NOT_HORIZONTAL = 'not horizontal';

export const PRIMITIVE_EXEMPTIONS: Record<string, { check: Check; why: string }[]> = {
  accordion: [{ check: 'direction', why: NOT_HORIZONTAL }],
  autocomplete: [{ check: 'direction', why: NOT_HORIZONTAL }],
  combobox: [{ check: 'direction', why: NOT_HORIZONTAL }],
  avatar: [
    { check: 'pattern', why: 'an image and its fallback: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  button: [
    { check: 'pattern', why: 'a native button: checkPattern has no button pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  calendar: [{ check: 'pattern', why: 'a date grid: checkPattern has no grid pattern' }],
  canvas: [
    { check: 'pattern', why: 'a node editor: no APG pattern' },
    { check: 'direction', why: 'arrows move a node in space, the same in both directions' },
  ],
  chart: [{ check: 'pattern', why: 'a data chart: no APG chart pattern' }],
  checkbox: [{ check: 'direction', why: NOT_HORIZONTAL }],
  checkboxGroup: [{ check: 'direction', why: NOT_HORIZONTAL }],
  collapsible: [{ check: 'direction', why: NOT_HORIZONTAL }],
  command: [{ check: 'direction', why: NOT_HORIZONTAL }],
  dialog: [{ check: 'direction', why: NOT_HORIZONTAL }],
  drawer: [
    {
      check: 'direction',
      why: 'arrows follow the physical side the sheet resolved, which right to left already mirrors',
    },
  ],
  field: [
    { check: 'pattern', why: 'a label and messages around a control: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  fieldSet: [
    { check: 'pattern', why: 'a legend and messages around controls: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  fileInput: [
    { check: 'pattern', why: 'a button and a drop zone: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  hoverCard: [
    { check: 'pattern', why: 'a pointer preview with no keyboard model: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  imageCropper: [
    { check: 'pattern', why: 'a crop box: no APG pattern' },
    { check: 'direction', why: 'arrows move the crop box in space, the same in both directions' },
  ],
  menu: [
    {
      check: 'server',
      why: 'content reads the `parent` option for a submenu’s label while it renders',
    },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  input: [
    { check: 'pattern', why: 'a native input: the browser’s own pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  inputGroup: [
    { check: 'pattern', why: 'a group around a native input: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  passwordInput: [
    { check: 'pattern', why: 'a native input and a toggle button: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  textarea: [
    { check: 'pattern', why: 'a native textarea: the browser’s own pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  nativeField: [
    { check: 'pattern', why: 'a native input: the browser’s own pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  numberInput: [{ check: 'direction', why: NOT_HORIZONTAL }],
  otpInput: [
    { check: 'pattern', why: 'a row of one-character inputs: no APG pattern' },
    {
      check: 'direction',
      why: 'arrows are physical, as DS PinInput’s Zag with no `dir` (R288); ArrowRight stops at the first empty cell, where Tab lands',
    },
  ],
  pagination: [
    { check: 'pattern', why: 'a list of buttons: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  popover: [{ check: 'direction', why: NOT_HORIZONTAL }],
  resizable: [
    {
      check: 'direction',
      why: 'a handle joins the tab order once its panels lay out, which jsdom never does; Resizable.test.tsx mirrors its keys',
    },
  ],
  scrollArea: [
    { check: 'pattern', why: 'a native scroller: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  select: [
    {
      check: 'server',
      why: 'items read the `items`, `multiple` and `parentLabel` options while they render',
    },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  toggle: [
    {
      check: 'pattern',
      why: 'one native toggle button: APG button has no keys of its own to check',
    },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  meter: [
    { check: 'pattern', why: 'a reading: APG meter has no keys to check' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  progress: [
    { check: 'pattern', why: 'a reading: no APG pattern with keys' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  timeline: [
    { check: 'pattern', why: 'a list or feed of events: checkPattern has no feed pattern' },
  ],
  timeList: [
    {
      check: 'pattern',
      why: 'its keys live on the input around it (the focused segment keeps focus): no standalone APG pattern',
    },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  separator: [
    { check: 'pattern', why: 'a static line: no APG pattern (a focusable one is a splitter)' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  slider: [
    {
      check: 'direction',
      why: 'arrows are physical, as DS Slider’s Zag with no `dir` (R288)',
    },
  ],
  stepper: [
    { check: 'pattern', why: 'steps as a list of buttons: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  switchPrimitive: [{ check: 'direction', why: NOT_HORIZONTAL }],
  toastRegion: [
    { check: 'pattern', why: 'a live region: no APG pattern' },
    { check: 'direction', why: NOT_HORIZONTAL },
  ],
  tokenInput: [
    {
      check: 'direction',
      why: 'arrows move the native caret, which the text direction already mirrors; only crossing a token is ours, pinned in tokenInput.test.ts',
    },
    {
      check: 'pattern',
      why: 'a rich text field: no APG pattern; its combobox side is checked with the trigger menu (Task 20)',
    },
  ],
  tooltip: [{ check: 'direction', why: NOT_HORIZONTAL }],
  tour: [
    { check: 'server', why: 'parts read the `steps` option for the shown step while they render' },
  ],
  tree: [
    {
      check: 'direction',
      why: 'a row expands on ArrowRight and collapses on ArrowLeft physically, as DS TreeView (R288)',
    },
  ],
  triggerMenu: [{ check: 'direction', why: NOT_HORIZONTAL }],
};
