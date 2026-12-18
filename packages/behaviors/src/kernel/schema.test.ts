import { describe, expect, it } from '@rstest/core';
import * as entry from '../index';
import {
  type CheckboxOptions,
  type CheckboxState,
  checkbox,
} from '../primitives/checkbox/checkboxPrimitive';
import { slider } from '../primitives/slider/sliderPrimitive';
import { tabs } from '../primitives/tabs/tabsPrimitive';
import { definePrimitive, type Primitive } from './definePrimitive';

// What each primitive kept off the DOM before the schema (its `options` array, plus `ids`), and
// `controller`: the schema must not let a prop start or stop reaching the DOM (R249).
// The overlays' `onOpenChangeComplete` (L1-07) is new and stays off the DOM too.
const KEPT: Record<string, string[]> = {
  accordion: [
    'multiple',
    'collapsible',
    'findable',
    'focusableWhenDisabled',
    'headingLevel',
    'keepMounted',
  ],
  autocomplete: [
    'onOpenChangeComplete',
    'onSubmit',
    'items',
    'emptyItems',
    'filter',
    'inlineComplete',
    'autoHighlight',
    'openOnFocus',
    'submitOnSelect',
    'status',
    'onHighlight',
    'onLoadMore',
    'announcement',
    'loop',
    'disabled',
    'readOnly',
    'required',
    'name',
    'form',
  ],
  avatar: [],
  button: [
    'disabled',
    'focusableWhenDisabled',
    'type',
    'pending',
    'pendingAnnouncement',
    'onActionError',
    'action',
  ],
  calendar: [
    'mode',
    'min',
    'max',
    'unavailable',
    'allowUnavailable',
    'months',
    'pageBy',
    'weekStartsOn',
    'weekdayFormat',
    'locale',
    'timeZone',
    'today',
    'fixedWeeks',
    'showOutsideDays',
    'readOnly',
    'disabled',
    'timed',
    'picked',
  ],
  canvas: ['nodes', 'nodeSize'],
  checkbox: ['value', 'parent'],
  checkboxGroup: ['allValues'],
  collapsible: ['disabled', 'onOpenChangeComplete'],
  combobox: [
    'onOpenChangeComplete',
    'multiple',
    'maxSelected',
    'pendingAnnouncement',
    'items',
    'emptyItems',
    'filter',
    'autoHighlight',
    'keepQuery',
    'allowCustomValue',
    'status',
    'onHighlight',
    'onLoadMore',
    'announcement',
    'loop',
    'disabled',
    'readOnly',
    'required',
    'name',
    'form',
  ],
  command: ['autoHighlight', 'loop', 'count', 'status', 'onLoadMore', 'announcement'],
  dateInput: [
    'kind',
    'granularity',
    'hourCycle',
    'locale',
    'layout',
    'segmentText',
    'min',
    'max',
    'unavailable',
    'autoFocus',
  ],
  dateRangeInput: ['granularity', 'hourCycle', 'locale', 'layout', 'segmentText', 'autoFocus'],
  dialog: [
    'onOpenChangeComplete',
    'closeOnEscape',
    'closeOnOutsidePress',
    'outsidePress',
    'escapeWithFocusOutside',
    'dismissible',
    'onDismissAttempt',
    'initialFocus',
    'finalFocus',
    'onActionError',
    'persistentElements',
    'pendingAnnouncement',
  ],
  drawer: [
    'onOpenChangeComplete',
    'closeOnEscape',
    'closeOnOutsidePress',
    'outsidePress',
    'escapeWithFocusOutside',
    'dismissible',
    'onDismissAttempt',
    'initialFocus',
    'finalFocus',
    'onActionError',
    'persistentElements',
    'pendingAnnouncement',
    'side',
    'motion',
    'snapPoints',
    'defaultSnapPoint',
    'onSnapPointChange',
    'defaultSize',
    'onSizeChange',
    'onSizeCommit',
    'minSize',
    'maxSize',
  ],
  field: [],
  fieldSet: [],
  fileInput: ['onReject', 'maxSize', 'minSize', 'validate'],
  hoverCard: [
    'onOpenChangeComplete',
    'onPayloadChange',
    'disabled',
    'tab',
    'openDelay',
    'closeDelay',
    'positioning',
  ],
  imageCropper: ['aspectRatio', 'minZoom', 'maxZoom', 'requests'],
  listbox: [
    'multiple',
    'deselectable',
    'loop',
    'orientation',
    'items',
    'onHighlight',
    'onLoadMore',
    'status',
  ],
  menu: [
    'onOpenChangeComplete',
    'positioning',
    'anchorPoint',
    'anchor',
    'highlightedValue',
    'defaultHighlightedValue',
    'onHighlightChange',
    'closeOnSelect',
    'closeOnInteractOutside',
    'finalFocus',
    'loop',
    'onSelect',
    'onAction',
    'pendingAnnouncement',
    'modal',
    'tab',
    'onPayloadChange',
    'parent',
  ],
  // New (Task 9): no options of its own, and it renders nothing.
  input: [],
  inputGroup: ['clearOnEscape'],
  nativeField: [],
  numberInput: [
    'onValueCommit',
    'onValueInvalid',
    'onFocusChange',
    'step',
    'largeStep',
    'smallStep',
    'allowMouseWheel',
    'clampValueOnBlur',
    'focusInputOnChange',
    'spinOnPress',
  ],
  otpInput: [
    'onValueCommit',
    'onValueInvalid',
    'pattern',
    'sanitizeValue',
    'selectOnFocus',
    'blurOnComplete',
    'autoSubmit',
    'autoFocus',
  ],
  meter: ['min', 'max', 'format', 'locale', 'getValueLabel', 'valueText', 'value'],
  passwordInput: [
    'autoComplete',
    'name',
    'form',
    'required',
    'disabled',
    'readOnly',
    'pressedState',
    'controlId',
  ],
  pagination: ['pageCount', 'total', 'siblings', 'boundaries', 'getHref', 'disabled'],
  popover: [
    'onOpenChangeComplete',
    'positioning',
    'anchor',
    'closeOnEscape',
    'closeOnOutsidePress',
    'dismissible',
    'onDismissAttempt',
    'finalFocus',
    'initialFocus',
  ],
  radioGroup: ['orientation', 'focusableWhenReadOnly', 'scope'],
  rating: [
    'defaultValue',
    'onValueChange',
    'max',
    'step',
    'deselectable',
    'disabled',
    'readOnly',
    'required',
    'name',
    'form',
    'loop',
    'getValueLabel',
  ],
  resizable: [
    'defaultLayout',
    'onLayoutCommit',
    'orientation',
    'disabled',
    'step',
    'largeStep',
    'autoSaveId',
    'storage',
    'doubleClick',
  ],
  scrollArea: ['tabStop', 'stickToEnd', 'stickThreshold'],
  select: [
    'onOpenChangeComplete',
    'finalFocus',
    'items',
    'allowParentSelection',
    'highlightOnOpen',
    'parentLabel',
    'multiple',
    'highlightedValue',
    'defaultHighlightedValue',
    'onHighlightChange',
    'onHighlight',
    'closeOnSelect',
    'deselectable',
    'disabled',
    'loop',
    'positioning',
    'onSelect',
    'loadChildren',
    'loadAnnouncement',
    'search',
    'onLoadMore',
    'status',
    // New with the result announcements (UI SDK select-parts): options only, never on the DOM.
    'query',
    'announcement',
  ],
  progress: ['min', 'max', 'format', 'locale', 'getValueLabel', 'valueText', 'value'],
  separator: ['orientation', 'decorative'],
  // `cancelDragOnEscape` reached the DOM before (a React unknown-prop warning); now it stays off.
  slider: ['onValueCommit', 'largeStep', 'cancelDragOnEscape'],
  stepper: [],
  switchPrimitive: ['value'],
  tabs: [
    'orientation',
    'activationMode',
    'loop',
    'findable',
    'focusableWhenDisabled',
    'autoSelect',
  ],
  textarea: ['autoResize', 'onSubmit', 'submitShortcut'],
  timeInput: [
    'kind',
    'granularity',
    'hourCycle',
    'locale',
    'layout',
    'segmentText',
    'min',
    'max',
    'unavailable',
    'autoFocus',
  ],
  timeline: ['orientation', 'loop', 'feed', 'busy', 'interactive'],
  timeList: ['value', 'step', 'hourCycle', 'disabled', 'defaultOpen', 'onOpenChange', 'onPick'],
  toastRegion: [
    'store',
    'label',
    'gap',
    'max',
    'onActionError',
    'pendingAnnouncement',
    'pauseOnHover',
    'pauseOnWindowBlur',
  ],
  toggle: ['disabled', 'focusableWhenDisabled', 'scope'],
  toggleGroup: ['multiple', 'deselectable', 'loop', 'focusableWhenDisabled', 'scope'],
  tokenInput: [
    'onSubmit',
    'submitShortcut',
    'tokenDeletion',
    'copy',
    'codec',
    'getTokenDescription',
    'history',
    'disabled',
    'readOnly',
    'required',
    'name',
    'form',
  ],
  toolbar: ['loop', 'focusableWhenDisabled'],
  tooltip: [
    'onOpenChangeComplete',
    'onPayloadChange',
    'closeOnPress',
    'toggleable',
    'type',
    'openDelay',
    'closeDelay',
    'closeOnPointerDown',
    'closeOnEscape',
    'closeOnScroll',
    'interactive',
    'disabled',
    'positioning',
  ],
  tour: ['steps', 'closeOnInteractOutside', 'closeOnEscape', 'keyboardNavigation'],
  triggerMenu: [
    'triggers',
    'editor',
    'onOpenChangeComplete',
    'onQueryChange',
    'onSelect',
    'pendingAnnouncement',
    'status',
    'autoHighlight',
    'onHighlight',
    'loop',
    'shortcut',
  ],
  tree: [
    'multiple',
    'selectable',
    'checkStrategy',
    'items',
    'onHighlight',
    'onLoadMore',
    'onAction',
    'loadChildren',
    'current',
    'navigation',
    'status',
  ],
};

const isPrimitive = (value: unknown): value is Primitive<unknown, unknown, unknown, unknown> =>
  typeof value === 'object' && value !== null && 'config' in value && 'create' in value;

describe('option schema', () => {
  it('each primitive keeps the option names it kept off the DOM', () => {
    const primitives = Object.entries(entry).filter(([, value]) => isPrimitive(value));
    expect(primitives.map(([name]) => name).sort()).toEqual(Object.keys(KEPT).sort());
    for (const [name, value] of primitives) {
      const primitive = value as Primitive<unknown, unknown, unknown, unknown>;
      expect([name, primitive.options]).toEqual([
        name,
        [...(KEPT[name] ?? []), 'ids', 'controller'],
      ]);
      for (const key of primitive.config.controlled ?? []) {
        expect([name, primitive.options.includes(key)]).toEqual([name, false]);
      }
    }
  });

  it('schema kinds are readable at runtime', () => {
    expect(tabs.schema.orientation).toBe('string');
    expect(slider.schema.onValueCommit).toBe('callback');
    expect(checkbox.schema.checked).toBe('boolean');
    expect(slider.schema.value).toBe('number');
  });

  it('a primitive with a concrete api fits the erased primitive type', () => {
    // Typecheck is the assertion: `AgentSurface` and the config use method syntax. `O` and `S`
    // stay (the adapter's `Primitive<O, S, unknown, unknown>`): `controlled` has no erased form.
    const erased: Primitive<CheckboxOptions, CheckboxState, unknown, unknown> = checkbox;
    expect(erased.name).toBe('checkbox');
  });

  it('a misspelled option is a type error', () => {
    const misspelled = definePrimitive({
      name: 'misspelled',
      state: (_options: { orientation?: string }) => ({ open: false }),
      // @ts-expect-error `orientaton` is not an option or a state key
      options: { orientaton: 'string' },
      api: () => ({}),
      slots: { root: {} },
    });
    expect(misspelled.schema).toEqual({ orientaton: 'string' });
  });

  it('the agent surface is typed by the api and state', () => {
    const typed = definePrimitive({
      name: 'typed',
      state: (_options: { open?: boolean }) => ({ open: false }),
      options: { open: 'boolean' },
      api: ctx => ({ show: () => ctx.store.set({ open: true }) }),
      agent: {
        actions: {
          show: api => api.show(),
          // @ts-expect-error the api has no `hide`
          hide: api => api.hide(),
        },
        read: state => ({ open: state.open }),
        // @ts-expect-error the state has no `expanded`
        shown: state => state.expanded,
      },
      slots: { root: {} },
    });
    expect(Object.keys(typed.config.agent?.actions ?? {})).toEqual(['show', 'hide']);
    const instance = tabs.create({}, 't1');
    expect(instance.name).toBe('tabs');
    expect(instance.primitive).toBe(tabs);
  });
});
