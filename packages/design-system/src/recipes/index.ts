// `@wallarm-org/design-system/recipes`: the DS look as plain class strings and cva recipes, with
// no Ark or Zag behind them, so an app (or an agent) can build a missing component on
// `@wallarm-org/behaviors` and still look like the DS. Aliases of DS class constants, plus `focusRingClasses`
// and `cn`, `toggleButtonRecipe` (a copy: DS keeps it private; `recipes.test.ts` renders the DS
// component as its oracle), and the `…PartRecipe`s: a DS recipe plus literal classes for the state
// attributes behaviors parts write (`aria-disabled`, presence `data-readonly`), inert on DS markup.
// The names are public API: `recipes.test.ts` snapshots them, and `parse-recipes.ts` reads the
// one-line JSDoc of each export as its visual role (keep one `const` per export, JSDoc first line).

import { cva } from 'class-variance-authority';
import { type ClassArray, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import {
  accordionContentInnerVariants,
  accordionContentVariants,
  accordionIndicatorVariants,
  accordionItemVariants,
  accordionTriggerTitleVariants,
  accordionTriggerVariants,
} from '../components/Accordion/classes';
import {
  avatarFallbackVariants,
  avatarImageClassNames,
  avatarPlateVariants,
  avatarVariants,
} from '../components/Avatar/classes';
import { badgeVariants } from '../components/Badge/classes';
import { buttonVariants } from '../components/Button/classes';
import { buttonBaseVariants } from '../components/ButtonBase/classes';
import { cardVariants } from '../components/Card/classes';
import {
  chartHoverCardClasses,
  chartHoverCardDotClasses,
  chartHoverCardRowClasses,
} from '../components/Chart/classes';
import { chatInputBoxVariants, chatInputTextareaVariants } from '../components/ChatInput/classes';
import { checkmarkClassNames } from '../components/Checkmark/classes';
import { codeSnippetRootVariants } from '../components/CodeSnippet/classes';
import {
  commandBodyVariants,
  commandContentVariants,
  commandFooterVariants,
  commandGroupLabelVariants,
  commandInputVariants,
  commandItemVariants,
} from '../components/Command/classes';
import { dialogContentClassNames, dialogPositionerClassNames } from '../components/Dialog/classes';
import { drawerContentVariants, drawerPositionerVariants } from '../components/Drawer/classes';
import {
  dropdownMenuClassNames,
  dropdownMenuItemIndicatorClassName,
  dropdownMenuItemVariants,
  dropdownMenuLabelVariants,
} from '../components/DropdownMenu/classes';
import {
  fieldActionClassNames,
  fieldDescriptionClassNames,
  fieldErrorClassNames,
  fieldLabelClassNames,
  fieldLegendClassNames,
  fieldVariants,
} from '../components/Field/classes';
import {
  fileUploadDropzoneVariants,
  fileUploadErrorClassNames,
  fileUploadItemActionsClassNames,
  fileUploadItemDescriptionClassNames,
  fileUploadItemIconClassNames,
  fileUploadItemNameClassNames,
  fileUploadItemVariants,
} from '../components/FileUpload/classes';
import {
  filterCascadeItemClassNames,
  filterCascadePanelClassNames,
  filterCascadePositionerClassNames,
} from '../components/FilterCascade/classes';
import {
  filterDropdownControlVariants,
  filterDropdownTriggerVariants,
} from '../components/FilterDropdown/classes';
import {
  segmentTextVariants as filterChipSegmentVariants,
  chipVariants as filterChipVariants,
} from '../components/FilterInput/FilterInputField/FilterInputChip/classes';
import { inputVariants } from '../components/Input/classes';
import { inputGroupAddonVariants, inputGroupVariants } from '../components/InputGroup/classes';
import {
  otpInputCellVariants,
  otpInputControlVariants,
  otpInputGroupVariants,
  otpInputSeparatorVariants,
} from '../components/InputOTP/classes';
import { kbdVariants } from '../components/Kbd/classes';
import { linkVariants } from '../components/Link/classes';
import {
  numberInputControlVariants,
  numberInputFieldVariants,
  numberInputRootVariants,
  numberInputTriggerVariants,
} from '../components/NumberInput/classes';
import { numericBadgeVariants } from '../components/NumericBadge/classes';
import { overlayClassNames } from '../components/Overlay/classes';
import {
  paginationEllipsisVariants,
  paginationItemVariants,
} from '../components/Pagination/classes';
import { popoverSurfaceClassNames } from '../components/Popover/classes';
import { progressRangeVariants, progressTrackVariants } from '../components/Progress/classes';
import { resizableHandleVariants } from '../components/Resizable/classes';
import {
  scrollAreaScrollbarThumbVariants,
  scrollAreaScrollbarVariants,
} from '../components/ScrollArea/classes';
import {
  segmentedControlIndicatorClassNames,
  segmentedControlItemClassNamesBase,
  segmentedControlVariants,
} from '../components/SegmentedControl/classes';
import { selectFooterVariants, selectInputVariants } from '../components/Select/classes';
import { separatorVariants } from '../components/Separator/classes';
import { skeletonVariants } from '../components/Skeleton/classes';
import {
  sliderControlClassNames,
  sliderMarkerClassNames,
  sliderMarkerGroupClassNames,
  sliderRangeClassNames,
  sliderThumbClassNames,
  sliderTrackClassNames,
  sliderVariants,
} from '../components/Slider/classes';
import { splitButtonVariants } from '../components/SplitButton/classes';
import {
  stepperIndicatorVariants,
  stepperItemVariants,
  stepperListVariants,
  stepperSeparatorLineClassNames,
  stepperSeparatorVariants,
  stepperTitleVariants,
  stepperTriggerVariants,
} from '../components/Stepper/classes';
import {
  tableBodyCellVariants,
  tableContainerVariants,
  tableHeadCellVariants,
} from '../components/Table/classes';
import {
  tabsListIndicatorVariants,
  tabsListVariants,
  tabsTriggerVariants,
} from '../components/Tabs/classes';
import { tagVariants } from '../components/Tag/classes';
import { textareaHeightVariants, textareaPaddingVariants } from '../components/Textarea/classes';
import { toastVariants } from '../components/Toast/classes';
import { tooltipContentVariants } from '../components/Tooltip/classes';
import {
  tourBodyVariants,
  tourContentVariants,
  tourFooterVariants,
  tourPositionerVariants,
  tourProgressVariants,
  tourSpotlightVariants,
} from '../components/Tour/classes';
import { treeViewRowVariants } from '../components/TreeView/classes';

/** Floating surface of a popover, hover card or listbox panel. @experimental */
export const surfaceClasses = popoverSurfaceClassNames;
/**
 * Frame of an always-visible, in-flow list or table, like a transfer list's two panels. Add the
 * padding and the scroll after it with `cn`. @experimental
 */
export const listPanelClasses = /* @__PURE__ */ tableContainerVariants();
/** Panel of a dropdown menu, select or combobox list. @experimental */
export const menuPanelClasses = dropdownMenuClassNames;
/**
 * One row of a menu or listbox (`variant`: default, brand, destructive). Its `flex` beats the
 * `hidden` attribute a filtered list writes, so add `[&[hidden]]:hidden`. @experimental
 */
export const menuItemRecipe = dropdownMenuItemVariants;
/**
 * Check or radio indicator slot inside a menu row. Its `flex` beats the `hidden` attribute, so add
 * `[&[hidden]]:hidden` when a part hides an unselected indicator. @experimental
 */
export const menuItemIndicatorClasses = dropdownMenuItemIndicatorClassName;
/** Group heading inside a menu or listbox. @experimental */
export const menuGroupLabelRecipe = dropdownMenuLabelVariants;
/** Base of every pressable control: size, padding, focus ring, disabled state. @experimental */
export const buttonBaseRecipe = buttonBaseVariants;
/** Button colors on top of `buttonBaseRecipe` (variant, color). @experimental */
export const buttonRecipe = buttonVariants;
/**
 * `buttonBaseRecipe` that also takes the disabled look from `aria-disabled` or `data-disabled`, for
 * a button that stays focusable when disabled (`focusableWhenDisabled`). Same classes otherwise.
 * @experimental
 */
export const buttonBasePartRecipe = (props?: Parameters<typeof buttonBaseVariants>[0]): string =>
  clsx(
    buttonBaseVariants(props),
    'aria-disabled:cursor-not-allowed aria-disabled:[&_*]:pointer-events-none',
    'data-disabled:cursor-not-allowed data-disabled:[&_*]:pointer-events-none',
  );
// The `disabled:` look of `buttonVariants`, per variant and color, for `aria-disabled` and
// `data-disabled`. `!` beats its `hover:not-disabled:` and `active:not-disabled:` fills.
// ponytail: `neutral-alt` keeps its plain `active:` fill on press, as native `disabled` can't.
const buttonPartVariants = /* @__PURE__ */ cva('', {
  variants: {
    variant: { primary: '', outline: '', ghost: '', secondary: '' },
    color: {
      brand: '',
      neutral: 'aria-disabled:opacity-50 data-disabled:opacity-50',
      'neutral-alt': 'aria-disabled:opacity-50 data-disabled:opacity-50',
      destructive: '',
    },
  },
  compoundVariants: [
    {
      color: ['brand', 'destructive'],
      variant: 'primary',
      className:
        'aria-disabled:overlay-states-on-fill-disabled! data-disabled:overlay-states-on-fill-disabled!',
    },
    {
      color: 'brand',
      variant: ['ghost', 'secondary'],
      className:
        'aria-disabled:bg-states-brand-default-alt! aria-disabled:opacity-50 data-disabled:bg-states-brand-default-alt! data-disabled:opacity-50',
    },
    {
      color: ['neutral', 'destructive'],
      variant: 'outline',
      className: 'aria-disabled:before:bg-transparent! data-disabled:before:bg-transparent!',
    },
    {
      color: 'destructive',
      variant: 'outline',
      className: 'aria-disabled:opacity-50 data-disabled:opacity-50',
    },
    {
      color: 'neutral',
      variant: 'ghost',
      className: 'aria-disabled:bg-transparent! data-disabled:bg-transparent!',
    },
    {
      color: 'neutral',
      variant: 'secondary',
      className:
        'aria-disabled:bg-states-primary-default-alt! data-disabled:bg-states-primary-default-alt!',
    },
    {
      color: 'destructive',
      variant: ['ghost', 'secondary'],
      className:
        'aria-disabled:bg-states-danger-default-alt! aria-disabled:opacity-50 data-disabled:bg-states-danger-default-alt! data-disabled:opacity-50',
    },
  ],
});
/**
 * `buttonRecipe` that also takes the disabled look from `aria-disabled` or `data-disabled`; pair it
 * with `buttonBasePartRecipe`. Same classes otherwise. @experimental
 */
export const buttonPartRecipe = (props?: Parameters<typeof buttonVariants>[0]): string =>
  clsx(buttonVariants(props), buttonPartVariants(props));
/**
 * Toggle button colors on top of `buttonBaseRecipe` (`variant`, `color`, `active`), as
 * `ToggleButton`. Style the pressed look from `active`, the part's own pressed state. @experimental
 */
export const toggleButtonRecipe = /* @__PURE__ */ cva('disabled:opacity-50', {
  variants: {
    variant: {
      outline: 'border-1 disabled:opacity-50 not-focus:shadow-xs',
      ghost: 'bg-transparent border-1 border-transparent',
    },
    color: {
      brand: '',
      neutral: 'focus-visible:ring-focus-primary data-[focus=true]:ring-focus-primary',
    },
    active: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    {
      color: 'neutral',
      variant: 'outline',
      active: false,
      className:
        'border-1 border-border-primary bg-component-outline-button-bg overlay hover:overlay-states-primary-hover active:overlay-states-primary-pressed',
    },
    {
      color: 'neutral',
      variant: 'outline',
      active: true,
      className:
        'border-border-primary bg-component-outline-button-bg overlay overlay-states-primary-active text-text-primary hover:overlay-states-primary-hover active:overlay-states-primary-pressed',
    },
    {
      color: 'neutral',
      variant: 'ghost',
      active: false,
      className:
        'bg-transparent border-1 border-transparent hover:bg-states-primary-hover active:bg-states-primary-pressed focus-visible:border-border-primary focus-visible:bg-component-outline-button-bg data-[focus=true]:border-border-primary data-[focus=true]:bg-component-outline-button-bg',
    },
    {
      color: 'neutral',
      variant: 'ghost',
      active: true,
      className:
        'overlay bg-states-primary-active text-text-primary hover:bg-states-primary-hover active:bg-states-primary-pressed',
    },
    {
      color: 'brand',
      variant: 'outline',
      active: false,
      className:
        'border-border-primary bg-component-outline-button-bg overlay text-text-primary hover:overlay-states-primary-hover active:overlay-states-primary-pressed focus-visible:ring-focus-primary data-[focus=true]:ring-focus-primary',
    },
    {
      color: 'brand',
      variant: 'outline',
      active: true,
      className:
        'border-border-brand bg-component-outline-button-bg overlay overlay-states-brand-active text-text-brand hover:overlay-states-brand-hover active:overlay-states-brand-pressed focus-visible:ring-focus-brand data-[focus=true]:ring-focus-brand',
    },
    {
      color: 'brand',
      variant: 'ghost',
      active: false,
      className:
        'hover:bg-states-primary-hover active:bg-states-primary-pressed focus-visible:border-border-primary focus-visible:ring-focus-primary focus-visible:bg-component-outline-button-bg data-[focus=true]:border-border-primary data-[focus=true]:ring-focus-primary data-[focus=true]:bg-component-outline-button-bg',
    },
    {
      color: 'brand',
      variant: 'ghost',
      active: true,
      className:
        'bg-states-brand-active overlay text-text-brand hover:bg-states-brand-hover active:bg-states-brand-pressed disabled:bg-states-brand-default-alt focus-visible:ring-focus-brand data-[focus=true]:ring-focus-brand',
    },
  ],
});
/**
 * `toggleButtonRecipe` that also takes the disabled look from `aria-disabled` or `data-disabled`,
 * for a toggle group item that stays focusable; pair it with `buttonBasePartRecipe`. Same classes
 * otherwise. @experimental
 */
export const toggleButtonPartRecipe = (props?: Parameters<typeof toggleButtonRecipe>[0]): string =>
  clsx(
    toggleButtonRecipe(props),
    'aria-disabled:opacity-50 data-disabled:opacity-50',
    props?.variant === 'ghost' && props.color === 'brand' && props.active
      ? 'aria-disabled:bg-states-brand-default-alt data-disabled:bg-states-brand-default-alt'
      : '',
  );
/**
 * Row of buttons joined at their edges, a main action and a menu trigger, as `SplitButton`.
 * @experimental
 */
export const splitButtonRecipe = splitButtonVariants;
/** Single-line text input box. @experimental */
export const inputRecipe = inputVariants;
/** Input box that holds addons around an inner input. @experimental */
export const inputGroupRecipe = inputGroupVariants;
/**
 * `inputGroupRecipe` that also reads a present `data-readonly` (`""`, as behaviors parts write it):
 * a read-only input gets no hover border and no focus ring. Same classes otherwise. @experimental
 */
export const inputGroupPartRecipe = (props?: Parameters<typeof inputGroupVariants>[0]): string =>
  clsx(
    inputGroupVariants(props),
    'has-[[data-slot=input][data-readonly]:not([data-readonly=false])]:ring-0!',
    'has-[[data-slot=input][data-readonly]:not([data-readonly=false]):not([aria-invalid=true])]:border-border-primary!',
    'has-[[data-slot=input][data-readonly]:not([data-readonly=false])[aria-invalid=true]]:border-border-strong-danger!',
  );
/** Icon, text or button addon inside an input group. @experimental */
export const inputGroupAddonRecipe = inputGroupAddonVariants;
/**
 * Textarea padding. A textarea is `cn(inputRecipe(…), textareaPaddingRecipe(…),
 * textareaHeightRecipe(…), '[scrollbar-width:thin]')`, as `Textarea.tsx` composes it. @experimental
 */
export const textareaPaddingRecipe = textareaPaddingVariants;
/** Textarea minimum height per size; see `textareaPaddingRecipe` for the composition. @experimental */
export const textareaHeightRecipe = textareaHeightVariants;
/** Form field wrapper laying out label, control, description and error. @experimental */
export const fieldRecipe = fieldVariants;
/** Field label text. @experimental */
export const fieldLabelClasses = fieldLabelClassNames;
/** Field helper text under the control. @experimental */
export const fieldDescriptionClasses = fieldDescriptionClassNames;
/** Field error message row. @experimental */
export const fieldErrorClasses = fieldErrorClassNames;
/** Legend of a fieldset of fields. @experimental */
export const fieldLegendClasses = fieldLegendClassNames;
/** Suffix for a link-styled action next to a field label, added after a link recipe. @experimental */
export const fieldActionClasses = fieldActionClassNames;
/** Tooltip bubble. @experimental */
export const tooltipRecipe = tooltipContentVariants;
/**
 * Side panel of a drawer. A dialog panel is `cn(drawerPanelRecipe(…), dialogPanelClasses)`, as
 * `DialogContent.tsx` does. @experimental
 */
export const drawerPanelRecipe = drawerContentVariants;
/** Centered dialog suffix, added after `drawerPanelRecipe(…)`. @experimental */
export const dialogPanelClasses = dialogContentClassNames;
/**
 * Fixed layer that holds a drawer or dialog panel above its backdrop. A dialog's is
 * `cn(drawerPositionerRecipe({ isResizing: false }), dialogPositionerClasses)`. @experimental
 */
export const drawerPositionerRecipe = drawerPositionerVariants;
/** Centered dialog positioner suffix, added after `drawerPositionerRecipe(…)`. @experimental */
export const dialogPositionerClasses = dialogPositionerClassNames;
/** Dimmed backdrop behind a modal dialog or drawer. @experimental */
export const backdropClasses = overlayClassNames;
/** Scrollbar track of a scroll area. @experimental */
export const scrollbarRecipe = scrollAreaScrollbarVariants;
/** Scrollbar thumb of a scroll area. @experimental */
export const scrollbarThumbRecipe = scrollAreaScrollbarThumbVariants;
/** Horizontal or vertical divider line. @experimental */
export const separatorRecipe = separatorVariants;
/**
 * Draggable line between resizable panels. The DS handle's classes, plus its brand bar on the
 * `data-dragging` and `data-hovering` a behaviors `ResizableHandle` writes (inert on DS markup).
 * Pass the group's `orientation`. @experimental
 */
export const resizableHandleRecipe = (
  props?: Parameters<typeof resizableHandleVariants>[0],
): string =>
  clsx(
    resizableHandleVariants(props),
    'data-dragging:before:opacity-100 data-hovering:before:opacity-100',
  );
/** Keyboard key chip for shortcut hints. @experimental */
export const kbdRecipe = kbdVariants;
/** Loading placeholder block. @experimental */
export const skeletonRecipe = skeletonVariants;
/** Removable or static tag chip. @experimental */
export const tagRecipe = tagVariants;
/** Status or count badge. @experimental */
export const badgeRecipe = badgeVariants;
/** Card container. @experimental */
export const cardRecipe = cardVariants;
/** Row of tabs over a bottom border. @experimental */
export const tabsListRecipe = tabsListVariants;
/** One tab in a tab list. @experimental */
export const tabsTriggerRecipe = tabsTriggerVariants;
/**
 * `tabsTriggerRecipe` that also dims an `aria-disabled` or `data-disabled` tab, which stays
 * focusable. Same classes otherwise. @experimental
 */
export const tabsTriggerPartRecipe = (props?: Parameters<typeof tabsTriggerVariants>[0]): string =>
  clsx(
    tabsTriggerVariants(props),
    'aria-disabled:opacity-50 aria-disabled:cursor-not-allowed',
    'data-disabled:opacity-50 data-disabled:cursor-not-allowed',
  );
/** Line under the selected tab, for `TabsIndicator` (it positions itself). @experimental */
export const tabsIndicatorRecipe = tabsListIndicatorVariants;
/** Segmented control track. @experimental */
export const segmentedControlRecipe = segmentedControlVariants;
/** Sliding indicator under the selected segment. @experimental */
export const segmentedControlIndicatorClasses = segmentedControlIndicatorClassNames;
/** One segment of a segmented control. @experimental */
export const segmentedControlItemClasses = segmentedControlItemClassNamesBase;
/** Slider rail, behind the filled range. @experimental */
export const sliderTrackClasses = sliderTrackClassNames;
/** Filled part of a slider rail, from the start to the thumb. @experimental */
export const sliderRangeClasses = sliderRangeClassNames;
/** Slider handle, the focusable `role="slider"` element itself. @experimental */
export const sliderThumbClasses = sliderThumbClassNames;
/** Slider root layout: label row, control and markers in a column. @experimental */
export const sliderRootClasses = /* @__PURE__ */ sliderVariants();
/** Box around a slider's track and thumbs that takes the pointer. @experimental */
export const sliderControlClasses = sliderControlClassNames;
/** Row of value markers under a slider. @experimental */
export const sliderMarkerGroupClasses = sliderMarkerGroupClassNames;
/** One value marker under a slider. @experimental */
export const sliderMarkerClasses = sliderMarkerClassNames;
/** One accordion item, the section around a trigger and its content (`variant`). @experimental */
export const accordionItemRecipe = accordionItemVariants;
/** Accordion trigger row (`variant`). @experimental */
export const accordionTriggerRecipe = accordionTriggerVariants;
/**
 * `accordionTriggerRecipe` that also dims an `aria-disabled` or `data-disabled` trigger, which stays
 * focusable, with no hover fill. Same classes otherwise. @experimental
 */
export const accordionTriggerPartRecipe = (
  props?: Parameters<typeof accordionTriggerVariants>[0],
): string =>
  clsx(
    accordionTriggerVariants(props),
    'aria-disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:hover:bg-transparent aria-disabled:active:bg-transparent',
    'data-disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:hover:bg-transparent data-disabled:active:bg-transparent',
  );
/** Title text inside an accordion trigger (`variant`). @experimental */
export const accordionTriggerTitleRecipe = accordionTriggerTitleVariants;
/** Chevron of an accordion trigger, turned by `data-state` (`variant`). @experimental */
export const accordionIndicatorRecipe = accordionIndicatorVariants;
/** Accordion content panel that animates its `--height` (`variant`). @experimental */
export const accordionContentRecipe = accordionContentVariants;
/** Padding box inside an accordion content panel (`variant`). @experimental */
export const accordionContentInnerRecipe = accordionContentInnerVariants;
/** Avatar root around the plate. @experimental */
export const avatarRecipe = avatarVariants;
/** Round avatar plate (`size`: sm, md, lg, xl). @experimental */
export const avatarPlateRecipe = avatarPlateVariants;
/** Avatar image filling the plate. @experimental */
export const avatarImageClasses = avatarImageClassNames;
/** Avatar initials or icon shown while the image is missing (`size`). @experimental */
export const avatarFallbackRecipe = avatarFallbackVariants;
/** Monospace code or JSON output block (`size`). @experimental */
export const codeBlockRecipe = codeSnippetRootVariants;
/** Text link (`type`, `size`, `weight`, `disabled`). It has no focus ring: add `focusRingClasses`. @experimental */
export const linkRecipe = linkVariants;
/** Count or step-number badge (`type`, `color`, `size`). @experimental */
export const numericBadgeRecipe = numericBadgeVariants;
/** Drop zone of a file upload. @experimental */
export const fileDropzoneRecipe = fileUploadDropzoneVariants;
/** One file row of a file upload. Uses physical `pl`/`pr`. @experimental */
export const fileItemRecipe = fileUploadItemVariants;
/** Icon box of a file row. @experimental */
export const fileItemIconClasses = fileUploadItemIconClassNames;
/** File name text of a file row. @experimental */
export const fileItemNameClasses = fileUploadItemNameClassNames;
/** Size or status text of a file row. @experimental */
export const fileItemDescriptionClasses = fileUploadItemDescriptionClassNames;
/** Action buttons at the end of a file row. @experimental */
export const fileItemActionsClasses = fileUploadItemActionsClassNames;
/** Error message under a file upload. @experimental */
export const fileErrorClasses = fileUploadErrorClassNames;
/** Number input box around the field and the stepper column (`size`). @experimental */
export const numberInputRecipe = numberInputRootVariants;
/** Text field inside a number input (`size`). @experimental */
export const numberInputFieldRecipe = numberInputFieldVariants;
/** Stepper column of a number input (`size`). Uses a physical `border-l`. @experimental */
export const numberInputControlRecipe = numberInputControlVariants;
/** Increment or decrement button in a number input's stepper column (`size`). @experimental */
export const numberInputTriggerRecipe = numberInputTriggerVariants;
/** Row of the groups and separators of a one-time-code input (`size`: default, display). @experimental */
export const otpInputControlRecipe = otpInputControlVariants;
/** Group of joined one-time-code cells (`size`). @experimental */
export const otpInputGroupRecipe = otpInputGroupVariants;
/** One one-time-code cell (`size`). Its joined corners use physical `l`/`r` sides. @experimental */
export const otpInputCellRecipe = otpInputCellVariants;
/** Dash between groups of one-time-code cells (`size`). @experimental */
export const otpInputSeparatorRecipe = otpInputSeparatorVariants;
/**
 * One page button of a pagination (`size`). It marks the page by `data-selected` and dims by
 * `disabled`: behaviors parts write `data-current` and `aria-disabled`. @experimental
 */
export const paginationItemRecipe = paginationItemVariants;
/** Gap marker between pagination pages (`size`). @experimental */
export const paginationEllipsisRecipe = paginationEllipsisVariants;
/** Field box of a select or multi-value input that holds tags (`multiple`). @experimental */
export const selectFieldRecipe = selectInputVariants;
/** Footer under a select list, for Apply and Reset (`variant`). @experimental */
export const selectFooterRecipe = selectFooterVariants;
/** One level panel of a nested select. @experimental */
export const cascadePanelClasses = filterCascadePanelClassNames;
/** Suffix for a nested select's option row, after `menuItemRecipe`. @experimental */
export const cascadeItemClasses = filterCascadeItemClassNames;
/** Suffix that makes a menu content a bare row of level panels, after `menuPanelClasses`. @experimental */
export const cascadePositionerClasses = filterCascadePositionerClassNames;
/** Panel of a command palette, with its open and close motion by `data-state`. @experimental */
export const commandPanelRecipe = commandContentVariants;
/** Search row at the top of a command palette. @experimental */
export const commandInputRowRecipe = commandInputVariants;
/** Scrolling list of a command palette. @experimental */
export const commandListRecipe = commandBodyVariants;
/** Group heading in a command palette. @experimental */
export const commandGroupLabelRecipe = commandGroupLabelVariants;
/** Footer with key hints under a command palette. @experimental */
export const commandFooterRecipe = commandFooterVariants;
/**
 * One command palette row (`active`, `disabled`). On a behaviors part add
 * `data-highlighted:` and `data-disabled:` classes, since the variants are booleans. @experimental
 */
export const commandItemRecipe = commandItemVariants;
/** Stepper's list of steps. @experimental */
export const stepperListRecipe = stepperListVariants;
/** One step of a stepper. @experimental */
export const stepperItemRecipe = stepperItemVariants;
/** Pressable area of a step. @experimental */
export const stepperTriggerRecipe = stepperTriggerVariants;
/** Step number or check circle (`status`). @experimental */
export const stepperIndicatorRecipe = stepperIndicatorVariants;
/** Step title text (`status`). @experimental */
export const stepperTitleRecipe = stepperTitleVariants;
/** Box that holds the line between steps. @experimental */
export const stepperSeparatorRecipe = stepperSeparatorVariants;
/** Line between steps, inside `stepperSeparatorRecipe`. @experimental */
export const stepperSeparatorLineClasses = stepperSeparatorLineClassNames;
/** Toast surface (`variant`: simple, extended). @experimental */
export const toastRecipe = toastVariants;
/** Table head cell. @experimental */
export const tableHeadCellRecipe = tableHeadCellVariants;
/** Table body cell, also a plain list row's cell. @experimental */
export const tableBodyCellRecipe = tableBodyCellVariants;
/** Dimmed cutout around a tour target (`type`: dialog, tooltip). @experimental */
export const tourSpotlightRecipe = tourSpotlightVariants;
/** Fixed layer that places a tour step (`type`). @experimental */
export const tourPositionerRecipe = tourPositionerVariants;
/** Tour step surface (`type`). @experimental */
export const tourContentRecipe = tourContentVariants;
/** Text area of a tour step (`type`). @experimental */
export const tourBodyRecipe = tourBodyVariants;
/** Button row of a tour step (`type`). @experimental */
export const tourFooterRecipe = tourFooterVariants;
/** Step counter of a tour (`type`). @experimental */
export const tourProgressRecipe = tourProgressVariants;
/** Rail of a progress bar or meter (`size`, `color`). @experimental */
export const progressTrackRecipe = progressTrackVariants;
/** Fill of a progress bar or meter inside `progressTrackRecipe` (`size`, `color`). @experimental */
export const progressRangeRecipe = progressRangeVariants;
/**
 * `progressRangeRecipe` for the behaviors `progress` or `meter` indicator, which sets its width
 * inline: also the DS indeterminate sweep on `data-indeterminate`. Same classes otherwise.
 * @experimental
 */
export const progressIndicatorPartRecipe = (
  props?: Parameters<typeof progressRangeVariants>[0],
): string =>
  clsx(
    progressRangeVariants(props),
    'data-indeterminate:w-1/2 data-indeterminate:transition-none data-indeterminate:animate-[progress-indeterminate_1s_ease-in-out_infinite]',
  );
/** Chat composer box around the editor (`withContext`, `disabled`). @experimental */
export const chatInputBoxRecipe = chatInputBoxVariants;
/** Chat composer text area. @experimental */
export const chatInputTextareaRecipe = chatInputTextareaVariants;
/** Filter condition chip (`error`). @experimental */
export const filterChipRecipe = filterChipVariants;
/** Attribute, operator or value text inside a filter chip (`variant`, `error`). @experimental */
export const filterChipSegmentRecipe = filterChipSegmentVariants;
/** Pill around a filter's trigger and its ✕ (`applied`, `clearable`), by `data-state` and `data-disabled`. @experimental */
export const filterPillRecipe = filterDropdownControlVariants;
/** Trigger button inside a filter pill (`clearable`). @experimental */
export const filterPillTriggerRecipe = filterDropdownTriggerVariants;
/** Check box, by `data-state` (`checked`, `indeterminate`, `unchecked`), holding a `Check` or `Minus` icon. @experimental */
export const checkboxClasses = checkmarkClassNames;
/** One row of a tree view. @experimental */
export const treeRowRecipe = treeViewRowVariants;
/** Hover card of a chart: the active point's or column's series and values. @experimental */
export const chartTooltipClasses = chartHoverCardClasses;
/** One row of a chart hover card: put the dot `absolute top-4 left-0`, the value `ml-auto`. @experimental */
export const chartTooltipRowClasses = chartHoverCardRowClasses;
/** Series dot of a chart legend or hover card, colored by `bg-current` and `chartColorRecipe`. @experimental */
export const chartDotClasses = chartHoverCardDotClasses;
const CHART_COLORS = {
  brand: 'text-w-orange-500',
  blue: 'text-blue-500',
  green: 'text-green-500',
  red: 'text-red-500',
  amber: 'text-amber-500',
  purple: 'text-purple-500',
  slate: 'text-badge-slate-dark-alt',
  teal: 'text-teal-500',
  cyan: 'text-cyan-500',
  indigo: 'text-indigo-500',
  pink: 'text-pink-500',
  rose: 'text-rose-500',
} as const;
/**
 * Text color of a chart series (`color`: the DS chart palette): marks draw with `currentColor`,
 * so one class colors a line, a bar, a legend dot and a hover card dot. @experimental
 */
export const chartColorRecipe = /* @__PURE__ */ cva('', {
  variants: { color: CHART_COLORS },
  defaultVariants: { color: 'slate' },
});
type ChartColor = NonNullable<Parameters<typeof chartColorRecipe>[0]>['color'];
// The DS chart palette's order (`Chart/lib/chartPalette`).
const CHART_ORDER = ['blue', 'brand', 'green', 'purple', 'amber', 'teal'] as const;
/**
 * Text color of a chart row: its model `tone` (a `chartColorRecipe` color, `slate` for a folded
 * "Other"), else the palette by the row's index. Takes `ChartRows`' row or a tooltip point's
 * `{ index: address.row, tone }`. @experimental
 */
export const chartSeriesColor = (row: { index: number; tone?: string | undefined }) =>
  chartColorRecipe({
    // A tone the palette doesn't have (a typo, a tone from elsewhere) falls back to the order.
    color:
      row.tone && Object.hasOwn(CHART_COLORS, row.tone)
        ? (row.tone as ChartColor)
        : CHART_ORDER[row.index % CHART_ORDER.length],
  });
/**
 * The plot of a chart: `relative`, 240px tall (override `h-*`), the focus ring; 0 tall while empty,
 * so the empty state stands in its place. @experimental
 */
export const chartPlotClasses =
  'relative h-240 w-full rounded-8 outline-none text-text-secondary focus-visible:ring-3 focus-visible:ring-focus-primary data-empty:h-0';
/** The svg of a chart plot (`ChartSurface`): fills the plot, labels may overhang. @experimental */
export const chartSurfaceClasses = 'absolute inset-0 overflow-visible';
/** Grid lines of a chart plot, on the `g` of `ChartGrid`. @experimental */
export const chartGridLineClasses = 'stroke-border-primary-light';
/** Tick label of a chart axis, in SVG `text` or on the `g` of `ChartAxis`. @experimental */
export const chartTickClasses = 'fill-text-secondary font-mono text-[10px]';
/** The tick labels of a chart axis (`ChartAxis`). @experimental */
export const chartAxisClasses = chartTickClasses;
/** A series line (`ChartLine`): 2px, dimmed while another series is emphasized. @experimental */
export const chartLineClasses =
  'fill-none stroke-2 transition-opacity data-dimmed:opacity-30 data-hidden:hidden';
/** A series area (`ChartArea`): a light fill of the series color. @experimental */
export const chartAreaClasses =
  'fill-current stroke-none opacity-15 transition-opacity data-dimmed:opacity-5';
/**
 * The bars of a series (`ChartRects`): filled with the series color, the active one outlined.
 * @experimental
 */
export const chartBarClasses =
  'fill-current transition-opacity data-dimmed:opacity-30 [&>rect]:stroke-bg-surface-1 [&>rect]:stroke-1 [&>rect[data-active]]:stroke-text-primary [&>rect[data-active]]:stroke-2';
/**
 * The cells of a heatmap row (`ChartRects` over `matrixLayout`): their opacity is the value,
 * the active one outlined. @experimental
 */
export const chartCellClasses =
  'fill-current [&>rect]:stroke-2 [&>rect]:stroke-transparent [&>rect[data-active]]:stroke-text-primary';
/** The dot on the active point (`ChartMarker`). @experimental */
export const chartMarkerClasses =
  'pointer-events-none fill-bg-surface-1 stroke-text-primary stroke-2';
/** The row of a chart legend's toggles. @experimental */
export const chartLegendClasses = 'flex flex-wrap items-center gap-6';
/**
 * Hairline cursor at the active point's x (`ChartCursor`, an SVG `line` behaviors' Chart moves by
 * `--chart-x` without a render). @experimental
 */
export const chartCursorClasses = 'pointer-events-none stroke-border-primary';
/**
 * Series toggle of a chart legend, by `aria-pressed`: its first child is the `chartDotClasses`
 * dot, hollow when the series is hidden. Add `focusRingClasses`. @experimental
 */
export const chartLegendItemClasses =
  'flex cursor-pointer items-center gap-4 rounded-4 px-4 py-2 text-xs text-text-primary outline-none transition-colors hover:bg-states-primary-hover aria-[pressed=false]:text-text-secondary aria-[pressed=false]:[&>span:first-child]:bg-transparent aria-[pressed=false]:[&>span:first-child]:ring-1 aria-[pressed=false]:[&>span:first-child]:ring-current';
/** Keyboard focus ring for an app-built control (see the focus guideline). @experimental */
export const focusRingClasses =
  'outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
// tailwind-merge doesn't know the DS radius steps and `icon-*`. `utils/cn` stays without them: DS
// components rely on it as it is.
const merge = /* @__PURE__ */ extendTailwindMerge<'icon'>({
  extend: {
    theme: { radius: [(value: string) => /^\d+$/.test(value)] },
    classGroups: { icon: [{ icon: [() => true] }] },
  },
});

/** Merges class names with Tailwind conflict resolution (clsx + tailwind-merge). @experimental */
export const cn = (...inputs: ClassArray): string => merge(clsx(inputs));
/** Variant props of a recipe: `VariantProps<typeof menuItemRecipe>`. @experimental */
export type { VariantProps } from 'class-variance-authority';
