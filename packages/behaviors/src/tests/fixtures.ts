// Every primitive `.` exports, closed over with options and the smallest
// markup that renders it, for the server and direction tables and the
// coverage matrix (R308, R309). Outside the build, like all of `src/tests`.
import {
  accordion,
  autocomplete,
  avatar,
  calendar,
  canvas,
  checkbox,
  checkboxGroup,
  combobox,
  command,
  createToastStore,
  dateInput,
  dateRangeInput,
  dialog,
  drawer,
  field,
  fieldSet,
  fileInput,
  hoverCard,
  imageCropper,
  listbox,
  menu,
  nativeField,
  numberInput,
  otpInput,
  pagination,
  popover,
  radioGroup,
  scrollArea,
  select,
  separator,
  slider,
  stepper,
  switchPrimitive,
  tabs,
  timeInput,
  toastRegion,
  toggleGroup,
  tokenInput,
  toolbar,
  tooltip,
  tour,
  tree,
  triggerMenu,
} from '../index';
import { fixture, type PrimitiveFixture } from '../testing/fixture';

/** The keys a horizontal primitive answers, in the order the direction check needs. */
const HORIZONTAL = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];

export const FIXTURES: Record<string, PrimitiveFixture> = {
  accordion: fixture(
    accordion,
    { defaultValue: ['a'] },
    '<root><item value="a"><heading><trigger value="a">A</trigger></heading><content value="a">A panel</content></item><item value="b"><heading><trigger value="b">B</trigger></heading><content value="b">B panel</content></item></root>',
  ),
  autocomplete: fixture(
    autocomplete,
    {},
    '<root><input aria-label="City"></input><content><list><item value="a">A</item></list></content></root>',
  ),
  avatar: fixture(
    avatar,
    {},
    '<root><image src="a.png" alt="Ada"></image><fallback>AL</fallback></root>',
  ),
  calendar: fixture(
    calendar,
    { defaultValue: '2026-01-15', today: '2026-01-15' },
    '<root><heading></heading><grid><week><day value="2026-01-14"><day-trigger value="2026-01-14">14</day-trigger></day><day value="2026-01-15"><day-trigger value="2026-01-15">15</day-trigger></day><day value="2026-01-16"><day-trigger value="2026-01-16">16</day-trigger></day></week></grid><previous>Prev</previous><next>Next</next></root>',
    HORIZONTAL,
  ),
  canvas: fixture(
    canvas,
    { nodes: [{ id: 'a', label: 'A', inputs: false, outputs: true }], edges: [] },
    '<root aria-label="Flow"><world><node value="a">A</node></world><instructions>Arrows move a node.</instructions></root>',
  ),
  checkbox: fixture(
    checkbox,
    {},
    '<root><control></control><label>Terms</label><input aria-label="Terms"></input></root>',
  ),
  checkboxGroup: fixture(
    checkboxGroup,
    { defaultValue: ['a'] },
    '<root aria-label="Toppings"></root>',
  ),
  combobox: fixture(
    combobox,
    { items: ['a', 'b'] },
    '<root><input aria-label="Plan"></input><content><list></list></content></root>',
  ),
  command: fixture(
    command,
    {},
    '<root><input aria-label="Search commands"></input><list><item value="copy">Copy</item><item value="paste">Paste</item></list></root>',
  ),
  dateInput: fixture(
    dateInput,
    { defaultValue: '2026-01-15', locale: 'en-US' },
    '<root aria-label="Date"><segment type="month"></segment><literal index="1">/</literal><segment type="day"></segment><literal index="3">/</literal><segment type="year"></segment><description>Day of arrival.</description></root>',
    HORIZONTAL,
  ),
  dateRangeInput: fixture(
    dateRangeInput,
    { locale: 'en-US' },
    '<root aria-label="Dates"><field><segment type="month"></segment><segment type="day"></segment><segment type="year"></segment></field><separator>–</separator><field end><segment type="month" end></segment><segment type="day" end></segment><segment type="year" end></segment></field></root>',
    HORIZONTAL,
  ),
  dialog: fixture(
    dialog,
    { defaultOpen: true },
    '<trigger>Edit</trigger><positioner><content><title>Edit profile</title><description>Make changes.</description><close>Done</close></content></positioner>',
  ),
  drawer: fixture(
    drawer,
    { defaultOpen: true },
    '<trigger>Filters</trigger><positioner><content><handle aria-label="Expand"></handle><title>Filters</title><close>Done</close></content></positioner>',
  ),
  field: fixture(
    field,
    {},
    '<root><label>Name</label><input data-field-control></input><description>Your name.</description></root>',
  ),
  fieldSet: fixture(
    fieldSet,
    {},
    '<root><legend>Address</legend><description>Where you live.</description></root>',
  ),
  fileInput: fixture(
    fileInput,
    {},
    '<root><dropzone>Drop files</dropzone><trigger>Choose</trigger><hidden-input></hidden-input></root>',
  ),
  hoverCard: fixture(
    hoverCard,
    { defaultOpen: true },
    '<trigger href="/ada">Ada</trigger><positioner><content>Ada Lovelace</content></positioner>',
  ),
  imageCropper: fixture(
    imageCropper,
    {},
    '<root><viewport><image src="a.png" alt="Photo"></image><selection></selection></viewport></root>',
  ),
  listbox: fixture(
    listbox,
    { orientation: 'horizontal' },
    '<root aria-label="Fruit"><item value="apple">Apple</item><item value="pear">Pear</item><item value="plum">Plum</item></root>',
    HORIZONTAL,
  ),
  menu: fixture(
    menu,
    { defaultOpen: true },
    '<trigger>Actions</trigger><positioner><content><item value="rename">Rename</item><item value="delete">Delete</item></content></positioner>',
  ),
  nativeField: fixture(nativeField, {}, '<root as="input" aria-label="Name"></root>'),
  numberInput: fixture(
    numberInput,
    { defaultValue: 2 },
    '<root><control><input aria-label="Count"></input><increment-trigger>+</increment-trigger><decrement-trigger>-</decrement-trigger></control></root>',
  ),
  otpInput: fixture(
    otpInput,
    { count: 3 },
    '<root><control><input index="0" aria-label="Digit 1"></input><input index="1" aria-label="Digit 2"></input><input index="2" aria-label="Digit 3"></input></control><hidden-input></hidden-input></root>',
    HORIZONTAL,
  ),
  pagination: fixture(
    pagination,
    { total: 30, pageSize: 10 },
    '<root><list><item><previous>Prev</previous></item><item><link page="1">1</link></item><item><link page="2">2</link></item><item><link page="3">3</link></item><item><next>Next</next></item></list></root>',
  ),
  popover: fixture(
    popover,
    { defaultOpen: true },
    '<trigger>Share</trigger><positioner><content aria-label="Share">Link<close>Close</close></content></positioner>',
  ),
  radioGroup: fixture(
    radioGroup,
    { defaultValue: 'b' },
    '<root aria-label="Size"><item value="a"><item-input aria-label="A"></item-input></item><item value="b"><item-input aria-label="B"></item-input></item><item value="c"><item-input aria-label="C"></item-input></item></root>',
    HORIZONTAL,
  ),
  scrollArea: fixture(
    scrollArea,
    {},
    '<root><viewport><content>Long text</content></viewport><scrollbar orientation="vertical"><thumb orientation="vertical"></thumb></scrollbar></root>',
  ),
  select: fixture(
    select,
    {
      defaultOpen: true,
      items: () => [
        { value: 'apple', label: 'Apple' },
        { value: 'pear', label: 'Pear' },
      ],
    },
    '<root><trigger aria-label="Fruit"><value-text placeholder="Pick"></value-text></trigger><positioner><content><item value="apple">Apple</item><item value="pear">Pear</item></content></positioner></root>',
  ),
  separator: fixture(separator, {}, '<root></root>'),
  slider: fixture(
    slider,
    { defaultValue: [40] },
    '<root><control><track><range></range></track><thumb index="0"><hidden-input index="0" aria-label="Volume"></hidden-input></thumb></control></root>',
    HORIZONTAL,
  ),
  stepper: fixture(
    stepper,
    { count: 3 },
    '<root><list><item index="0"><trigger index="0">One</trigger></item><item index="1"><trigger index="1">Two</trigger></item><item index="2"><trigger index="2">Three</trigger></item></list><content index="0">One</content><previous>Back</previous><next>Next</next></root>',
  ),
  switchPrimitive: fixture(
    switchPrimitive,
    {},
    '<root><control><thumb></thumb></control><label>Wi-Fi</label><input aria-label="Wi-Fi"></input></root>',
  ),
  tabs: fixture(
    tabs,
    { defaultValue: 'a' },
    '<root><list aria-label="Settings"><trigger value="a">Account</trigger><trigger value="b">Password</trigger><trigger value="c">Billing</trigger></list><content value="a">A</content><content value="b">B</content><content value="c">C</content></root>',
    HORIZONTAL,
  ),
  timeInput: fixture(
    timeInput,
    { locale: 'en-US' },
    '<root aria-label="Time"><segment type="hour"></segment><literal index="1">:</literal><segment type="minute"></segment><segment type="dayPeriod"></segment></root>',
    HORIZONTAL,
  ),
  toastRegion: fixture(toastRegion, { store: createToastStore() }, '<root></root>'),
  tokenInput: fixture(
    tokenInput,
    { defaultValue: ['Ask Ada'] },
    '<root><editor aria-label="Prompt"></editor><form-input></form-input></root>',
    HORIZONTAL,
  ),
  toggleGroup: fixture(
    toggleGroup,
    { multiple: true, defaultValue: ['b'] },
    '<root aria-label="Format"><item value="a">Bold</item><item value="b">Italic</item><item value="c">Underline</item></root>',
    HORIZONTAL,
  ),
  toolbar: fixture(
    toolbar,
    {},
    '<root aria-label="Format"><item value="bold">Bold</item><item value="italic">Italic</item><item value="underline">Underline</item></root>',
    HORIZONTAL,
  ),
  tooltip: fixture(
    tooltip,
    { defaultOpen: true },
    '<trigger>Save</trigger><positioner><content>Saves the file</content></positioner>',
  ),
  tour: fixture(
    tour,
    {
      steps: [
        { id: 'welcome', type: 'dialog' },
        { id: 'done', type: 'dialog' },
      ],
      defaultOpen: true,
    },
    '<positioner><content><title>Welcome</title><description>A short tour.</description><close>Skip</close></content></positioner>',
    HORIZONTAL,
  ),
  tree: fixture(
    tree,
    {},
    '<root aria-label="Files"><item value="src" branch><row value="src" branch>src</row><group value="src" branch><item value="index" parent="src"><row value="index">index.ts</row></item></group></item><item value="docs"><row value="docs">docs</row></item></root>',
    HORIZONTAL,
  ),
  triggerMenu: fixture(
    triggerMenu,
    { triggers: [{ char: '/' }] },
    '<root><input aria-label="Message"></input><content><list></list></content></root>',
  ),
};
