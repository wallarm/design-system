import { describe, expect, it } from '@rstest/core';

describe('behaviors', () => {
  it('loads', async () => {
    expect(await import('./index')).toBeDefined();
  });

  it('keeps the React adapter out of the root entry', async () => {
    const root: Record<string, unknown> = await import('./index');
    const react: Record<string, unknown> = await import('./react/index');
    for (const name of ['createParts', 'usePrimitive', 'useSlotState', 'Slot', 'mergeProps']) {
      expect(root[name]).toBeUndefined();
      expect(react[name]).toBeDefined();
    }
  });

  it('exports the selection, disclosure, tree navigation, layer and checked-state behaviors from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    const { createSelection } = await import('./behaviors/selection/selection');
    const { createDisclosure } = await import('./behaviors/motion/disclosure');
    expect(root.createSelection).toBe(createSelection);
    expect(root.createDisclosure).toBe(createDisclosure);
    const { createTreeNavigation } = await import('./behaviors/trees/treeNavigation');
    expect(root.createTreeNavigation).toBe(createTreeNavigation);
    const layers = await import('./behaviors/popups-and-layers/layers');
    for (const name of ['pushLayer', 'topLayer', 'layerShared'] as const) {
      expect(root[name]).toBe(layers[name]);
    }
    const checked = await import('./behaviors/selection/checked');
    for (const name of ['nextChecked', 'groupChecked', 'toggleAll'] as const) {
      expect(root[name]).toBe(checked[name]);
    }
  });

  it('exports the lazy children loader from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    expect(root.createLazyChildren).toBe(
      (await import('./behaviors/trees/lazyChildren')).createLazyChildren,
    );
  });

  it('exports the viewport, visual viewport and announce behaviors from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    expect(root.createViewport).toBe((await import('./behaviors/canvas/viewport')).createViewport);
    const visual = await import('./behaviors/platform/visualViewport');
    expect(root.bindViewport).toBe(visual.bindViewport);
    expect(root.bindAvoidKeyboard).toBe(visual.bindAvoidKeyboard);
    expect(root.announce).toBe((await import('./behaviors/platform/announce')).announce);
    expect(root.paintStyle).toBe((await import('./behaviors/motion/paintStyle')).paintStyle);
    expect(root.canvas).toBe((await import('./primitives/canvas/canvasPrimitive')).canvas);
    expect(root.edgePath).toBe((await import('./primitives/canvas/edgePath')).edgePath);
  });

  it('exports the move and spatial focus behaviors from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    const move = await import('./behaviors/moving-and-resizing/move');
    expect(root.createMove).toBe(move.createMove);
    expect(root.moveMessage).toBe(move.moveMessage);
    const spatial = await import('./behaviors/focus-and-keys/spatial');
    expect(root.spatialMove).toBe(spatial.spatialMove);
    expect(root.nearestInDirection).toBe(spatial.nearestInDirection);
  });

  it('exports the resize behavior from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    const resize = await import('./behaviors/moving-and-resizing/resize');
    expect(root.createResize).toBe(resize.createResize);
    expect(root.resizeBox).toBe(resize.resizeBox);
    expect(root.resizeCursors).toBe(resize.resizeCursors);
    expect(root.resizeMessage).toBe(resize.resizeMessage);
  });

  it('exports the tab order and focus trap behaviors from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    const tabbable: Record<string, unknown> = await import('./behaviors/focus-and-keys/tabbable');
    for (const name of [
      'bindTabStop',
      'focusables',
      'initialFocus',
      'isFocusable',
      'isTabbable',
      'nextTabbable',
      'positiveTabStops',
      'tabbables',
    ]) {
      expect(root[name]).toBe(tabbable[name]);
    }
    // `radioGroup` is the radio group primitive at the root.
    expect(root.tabRadioGroup).toBe(tabbable.radioGroup);
    const trap = await import('./behaviors/focus-and-keys/focusTrap');
    expect(root.trapFocus).toBe(trap.trapFocus);
    expect(root.insideActiveTrap).toBe(trap.insideActiveTrap);
  });

  it('exports the lasso behavior from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    const lasso = await import('./behaviors/selection/lasso');
    expect(root.createLasso).toBe(lasso.createLasso);
  });

  it('exports the connect behavior from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    const connect = await import('./behaviors/canvas/connect');
    expect(root.createConnect).toBe(connect.createConnect);
    expect(root.connectMessage).toBe(connect.connectMessage);
  });

  it('exports primitive configs from the root and their unstyled parts from ./react', async () => {
    const root: Record<string, unknown> = await import('./index');
    const react: Record<string, unknown> = await import('./react/index');
    const { tabs } = await import('./primitives/tabs/tabsPrimitive');
    const parts = await import('./react/parts/tabs/Tabs');
    expect(root.tabs).toBe(tabs);
    expect(react.tabs).toBeUndefined();
    for (const part of ['Root', 'List', 'Trigger', 'Content'] as const) {
      expect(react[`Tabs${part}`]).toBe(parts[part]);
      expect(root[`Tabs${part}`]).toBeUndefined();
    }
    const { accordion } = await import('./primitives/accordion/accordionPrimitive');
    const accordionParts = await import('./react/parts/accordion/Accordion');
    expect(root.accordion).toBe(accordion);
    for (const part of ['Root', 'Item', 'Heading', 'Trigger', 'Indicator', 'Content'] as const) {
      expect(react[`Accordion${part}`]).toBe(accordionParts[part]);
      expect(root[`Accordion${part}`]).toBeUndefined();
    }
    const { popover } = await import('./primitives/popover/popoverPrimitive');
    const popoverParts = await import('./react/parts/popover/Popover');
    expect(root.popover).toBe(popover);
    for (const part of ['Root', 'Trigger', 'Positioner', 'Content', 'Close'] as const) {
      expect(react[`Popover${part}`]).toBe(popoverParts[part]);
      expect(root[`Popover${part}`]).toBeUndefined();
    }
    expect(react.usePopoverState).toBe(popoverParts.usePopoverState);
    const { dialog } = await import('./primitives/dialog/dialogPrimitive');
    const dialogParts = await import('./react/parts/dialog/Dialog');
    expect(root.dialog).toBe(dialog);
    for (const part of [
      'Root',
      'Trigger',
      'Backdrop',
      'Positioner',
      'Content',
      'Title',
      'Description',
      'Close',
    ] as const) {
      expect(react[`Dialog${part}`]).toBe(dialogParts[part]);
      expect(root[`Dialog${part}`]).toBeUndefined();
    }
    expect(react.useDialogState).toBe(dialogParts.useDialogState);
    expect(react.createDialogParts).toBe(dialogParts.createDialogParts);
    const { scrollArea } = await import('./primitives/scrollArea/scrollAreaPrimitive');
    const scrollAreaParts = await import('./react/parts/scrollArea/ScrollArea');
    expect(root.scrollArea).toBe(scrollArea);
    for (const part of ['Root', 'Viewport', 'Content', 'Scrollbar', 'Thumb', 'Corner'] as const) {
      expect(react[`ScrollArea${part}`]).toBe(scrollAreaParts[part]);
      expect(root[`ScrollArea${part}`]).toBeUndefined();
    }
    expect(react.useScrollAreaState).toBe(scrollAreaParts.useScrollAreaState);
    expect(react.createScrollAreaParts).toBe(scrollAreaParts.createScrollAreaParts);
    const { command } = await import('./primitives/command/commandPrimitive');
    const commandParts = await import('./react/parts/command/Command');
    expect(root.command).toBe(command);
    for (const part of ['Root', 'Input', 'List', 'Item', 'Group', 'GroupLabel', 'Empty'] as const) {
      expect(react[`Command${part}`]).toBe(commandParts[part]);
      expect(root[`Command${part}`]).toBeUndefined();
    }
    expect(react.useCommandState).toBe(commandParts.useCommandState);
    expect(react.createCommandParts).toBe(commandParts.createCommandParts);
    const shortcut = await import('./behaviors/focus-and-keys/shortcut');
    for (const name of ['bindShortcut', 'isApple', 'matchesKey', 'matchesShortcut'] as const) {
      expect(root[name]).toBe(shortcut[name]);
    }
    expect(root.insideExiting).toBe(
      (await import('./behaviors/popups-and-layers/layers')).insideExiting,
    );
    const { tooltip } = await import('./primitives/tooltip/tooltipPrimitive');
    const tooltipParts = await import('./react/parts/tooltip/Tooltip');
    expect(root.tooltip).toBe(tooltip);
    for (const part of ['Root', 'Trigger', 'Positioner', 'Content'] as const) {
      expect(react[`Tooltip${part}`]).toBe(tooltipParts[part]);
      expect(root[`Tooltip${part}`]).toBeUndefined();
    }
    expect(react.useTooltipState).toBe(tooltipParts.useTooltipState);
    const { LayerParentContext } = await import('./react/LayerParentContext');
    expect(react.LayerParentContext).toBe(LayerParentContext);
    const { checkbox, checkboxGroup } = await import('./primitives/checkbox/checkboxPrimitive');
    const checkboxParts = await import('./react/parts/checkbox/Checkbox');
    expect(root.checkbox).toBe(checkbox);
    expect(root.checkboxGroup).toBe(checkboxGroup);
    for (const part of ['Root', 'Control', 'Label', 'Description', 'Input', 'GroupRoot'] as const) {
      expect(react[`Checkbox${part}`]).toBe(checkboxParts[part]);
      expect(root[`Checkbox${part}`]).toBeUndefined();
    }
    expect(react.useCheckboxState).toBe(checkboxParts.useCheckboxState);
    const { switchPrimitive } = await import('./primitives/switch/switchPrimitive');
    const switchParts = await import('./react/parts/switch/Switch');
    expect(root.switchPrimitive).toBe(switchPrimitive);
    for (const part of ['Root', 'Control', 'Thumb', 'Label', 'Description', 'Input'] as const) {
      expect(react[`Switch${part}`]).toBe(switchParts[part]);
      expect(root[`Switch${part}`]).toBeUndefined();
    }
    expect(react.useSwitchState).toBe(switchParts.useSwitchState);
    const { toggleGroup } = await import('./primitives/toggleGroup/toggleGroupPrimitive');
    const toggleGroupParts = await import('./react/parts/toggleGroup/ToggleGroup');
    expect(root.toggleGroup).toBe(toggleGroup);
    for (const part of ['Root', 'Item'] as const) {
      expect(react[`ToggleGroup${part}`]).toBe(toggleGroupParts[part]);
      expect(root[`ToggleGroup${part}`]).toBeUndefined();
    }
    expect(react.useToggleGroupState).toBe(toggleGroupParts.useToggleGroupState);
    const { toolbar } = await import('./primitives/toolbar/toolbarPrimitive');
    const toolbarParts = await import('./react/parts/toolbar/Toolbar');
    expect(root.toolbar).toBe(toolbar);
    for (const part of ['Root', 'Item', 'Separator'] as const) {
      expect(react[`Toolbar${part}`]).toBe(toolbarParts[part]);
      expect(root[`Toolbar${part}`]).toBeUndefined();
    }
    expect(react.useToolbarState).toBe(toolbarParts.useToolbarState);
    const { listbox } = await import('./primitives/listbox/listboxPrimitive');
    const listboxParts = await import('./react/parts/listbox/Listbox');
    expect(root.listbox).toBe(listbox);
    const listboxNames = ['Root', 'Item', 'ItemText', 'ItemDescription', 'ItemIndicator'] as const;
    for (const part of [...listboxNames, 'Group', 'GroupLabel'] as const) {
      expect(react[`Listbox${part}`]).toBe(listboxParts[part]);
      expect(root[`Listbox${part}`]).toBeUndefined();
    }
    expect(react.useListboxState).toBe(listboxParts.useListboxState);
    const { tree } = await import('./primitives/tree/treePrimitive');
    const treeParts = await import('./react/parts/tree/Tree');
    expect(root.tree).toBe(tree);
    for (const part of ['Root', 'Item', 'Row', 'Toggle', 'Group', 'Checkbox'] as const) {
      expect(react[`Tree${part}`]).toBe(treeParts[part]);
      expect(root[`Tree${part}`]).toBeUndefined();
    }
    expect(react.useTreeState).toBe(treeParts.useTreeState);
    expect(react.useTreeItem).toBe(treeParts.useTreeItem);
  });

  it('exports the tour primitive from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    const { tour } = await import('./primitives/tour/tourPrimitive');
    const { spotlightPath } = await import('./primitives/tour/spotlightPath');
    expect(root.tour).toBe(tour);
    expect(root.spotlightPath).toBe(spotlightPath);
    expect([root.SPOTLIGHT_OFFSET, root.SPOTLIGHT_RADIUS]).toEqual([8, 8]);
  });

  it('exports the toast store and timers from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    const toaster = await import('./primitives/toast/toaster');
    const timers = await import('./primitives/toast/toastTimers');
    for (const name of [
      'createToastStore',
      'defaultToastDuration',
      'REMOVE_DELAY',
      'sharedToastStore',
    ] as const) {
      expect(root[name]).toBe(toaster[name]);
    }
    for (const name of ['createToastTimers', 'toastPersists'] as const) {
      expect(root[name]).toBe(timers[name]);
    }
    const { toastRegion } = await import('./primitives/toast/toastRegionPrimitive');
    expect(root.toastRegion).toBe(toastRegion);
    const react: Record<string, unknown> = await import('./react');
    const parts = await import('./react/parts/toast/ToastRegion');
    for (const name of [
      'ToastRegion',
      'ToastRoot',
      'ToastTitle',
      'ToastDescription',
      'ToastClose',
      'useToastRegionState',
    ] as const) {
      expect(react[name]).toBe(parts[name]);
      expect(root[name]).toBeUndefined();
    }
  });

  it('exports the dateInput and timeInput primitives from the root and their parts from ./react', async () => {
    const root: Record<string, unknown> = await import('./index');
    const react: Record<string, unknown> = await import('./react');
    const primitive = await import('./primitives/dateInput/dateInputPrimitive');
    const model = await import('./primitives/dateInput/dateInputModel');
    const parts = await import('./react/parts/dateInput/DateInput');
    expect(root.dateInput).toBe(primitive.dateInput);
    expect(root.timeInput).toBe(primitive.timeInput);
    expect(root.layoutOf).toBe(model.layoutOf);
    expect(root.dateInputLabelOf).toBe(model.labelOf);
    // Model internals stay off the root (`Buffer` would shadow Node's global).
    for (const name of ['normalizeValue', 'valueOf', 'fieldsOf', 'typeDigit', 'Buffer']) {
      expect(Object.hasOwn(root, name)).toBe(false);
    }
    for (const kind of ['Date', 'Time'] as const) {
      for (const part of ['Root', 'Segment', 'Literal', 'Description', 'HiddenInput'] as const) {
        expect(react[`${kind}Input${part}`]).toBe(parts[`${kind}${part}`]);
        expect(root[`${kind}Input${part}`]).toBeUndefined();
      }
    }
    expect(react.useDateInputState).toBe(parts.useDateInputState);
    expect(react.useTimeInputState).toBe(parts.useTimeInputState);
  });
});

describe('dateRangeInput exports', () => {
  it('exports the dateRangeInput primitive from the root and its parts from ./react', async () => {
    const root: Record<string, unknown> = await import('./index');
    const react: Record<string, unknown> = await import('./react');
    const primitive = await import('./primitives/dateInput/dateRangeInputPrimitive');
    const parts: Record<string, unknown> = await import('./react/parts/dateInput/DateRangeInput');
    expect(root.dateRangeInput).toBe(primitive.dateRangeInput);
    for (const part of [
      'Root',
      'Field',
      'Segment',
      'Literal',
      'Separator',
      'Clear',
      'Description',
      'HiddenInput',
    ]) {
      expect(react[`DateRangeInput${part}`]).toBe(parts[`DateRangeInput${part}`]);
      expect(root[`DateRangeInput${part}`]).toBeUndefined();
    }
    expect(react.useDateRangeInputState).toBe(parts.useDateRangeInputState);
  });
});

describe('calendar exports', () => {
  it('exports the calendar primitive and its model names from the root, its parts from ./react', async () => {
    const root: Record<string, unknown> = await import('./index');
    const react: Record<string, unknown> = await import('./react');
    const primitive = await import('./primitives/calendar/calendarPrimitive');
    const model = await import('./primitives/calendar/calendarModel');
    const parts: Record<string, unknown> = await import('./react/parts/calendar/Calendar');
    expect(root.calendar).toBe(primitive.calendar);
    expect(root.isISOMonth).toBe(model.isISOMonth);
    expect(root.monthOf).toBe(model.monthOf);
    // The other model functions stay off the root.
    for (const name of ['normalizeCalendarValue', 'pressRange', 'moveDate', 'gridWeeks']) {
      expect(Object.hasOwn(root, name)).toBe(false);
    }
    for (const part of [
      'Root',
      'Heading',
      'Previous',
      'Next',
      'Grid',
      'Weekday',
      'Week',
      'Day',
      'DayTrigger',
    ]) {
      expect(react[`Calendar${part}`]).toBe(parts[`Calendar${part}`]);
      expect(root[`Calendar${part}`]).toBeUndefined();
    }
    expect(react.useCalendarState).toBe(parts.useCalendarState);
  });

  it('exports cropImage from the root', async () => {
    const root: Record<string, unknown> = await import('./index');
    expect(root.cropImage).toBe((await import('./image/cropImage')).cropImage);
  });

  it('exports imageCropper from the root, its parts from ./react', async () => {
    const root: Record<string, unknown> = await import('./index');
    const react: Record<string, unknown> = await import('./react');
    const parts: Record<string, unknown> = await import('./react/parts/imageCropper/ImageCropper');
    expect(root.imageCropper).toBe(
      (await import('./primitives/imageCropper/imageCropperPrimitive')).imageCropper,
    );
    for (const part of ['Root', 'Frame', 'Viewport', 'Image', 'Selection', 'Grid']) {
      expect(react[`ImageCropper${part}`]).toBe(parts[`ImageCropper${part}`]);
      expect(root[`ImageCropper${part}`]).toBeUndefined();
    }
    expect(react.useImageCropperState).toBe(parts.useImageCropperState);
    // The geometry stays off the root.
    for (const name of ['paint', 'cropAt', 'fullCrop', 'zoomOf']) {
      expect(Object.hasOwn(root, name)).toBe(false);
    }
  });
});

// Compile time: the root's calendar types.
// Compile time: the root's date input types.
// Compile time: the root's cropImage and imageCropper types.
export type {
  CalendarApi,
  CalendarCell,
  CalendarDayState,
  CalendarGridState,
  CalendarMonthReason,
  CalendarOptions,
  CalendarRangeValue,
  CalendarState,
  CalendarValue,
  CalendarValueReason,
  CropImageOptions,
  DateInputApi,
  DateInputFields,
  DateInputFormat,
  DateInputGranularity,
  DateInputKind,
  DateInputOptions,
  DateInputReason,
  DateInputSegmentData,
  DateInputSegmentType,
  DateInputState,
  DateMatchers,
  DateRangeInputApi,
  DateRangeInputChangeDetails,
  DateRangeInputOptions,
  DateRangeInputReason,
  DateRangeInputState,
  DateRangeInputValue,
  EditableType,
  ImageCrop,
  ImageCropperCropReason,
  ImageCropperOptions,
  ImageCropperState,
  ImageCropperZoomReason,
  ImageSource,
  ISOMonth,
  LayoutItem,
} from './index';
