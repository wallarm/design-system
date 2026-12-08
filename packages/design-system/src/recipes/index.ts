// `@wallarm-org/design-system/recipes`: the DS look as plain class strings and cva recipes, with
// no Ark or Zag behind them, so an app (or an agent) can build a missing component on
// `@wallarm-org/behaviors` and still look like the DS. Aliases only, plus `focusRingClasses` and `cn`.
// The names are public API: `recipes.test.ts` snapshots them, and `parse-recipes.ts` reads the
// one-line JSDoc of each export as its visual role (keep one `const` per export, JSDoc first line).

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
import { chatInputBoxVariants, chatInputTextareaVariants } from '../components/ChatInput/classes';
import { checkmarkClassNames } from '../components/Checkmark/classes';
import { codeSnippetRootVariants } from '../components/CodeSnippet/classes';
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
  segmentTextVariants as filterChipSegmentVariants,
  chipVariants as filterChipVariants,
} from '../components/FilterInput/FilterInputField/FilterInputChip/classes';
import { inputVariants } from '../components/Input/classes';
import { inputGroupAddonVariants, inputGroupVariants } from '../components/InputGroup/classes';
import {
  otpInputCellClassName,
  otpInputGroupClassName,
  otpInputSeparatorClassName,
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
import {
  scrollAreaScrollbarThumbVariants,
  scrollAreaScrollbarVariants,
} from '../components/ScrollArea/classes';
import {
  searchModalBodyVariants,
  searchModalContentVariants,
  searchModalFooterVariants,
  searchModalGroupLabelVariants,
  searchModalInputVariants,
  searchModalItemVariants,
} from '../components/SearchModal/classes';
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
export const listPanelClasses = tableContainerVariants();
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
/** Single-line text input box. @experimental */
export const inputRecipe = inputVariants;
/** Input box that holds addons around an inner input. @experimental */
export const inputGroupRecipe = inputGroupVariants;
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
/** Line under the selected tab, for `TabsIndicator` (add `absolute`). @experimental */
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
export const sliderRootClasses = sliderVariants();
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
/** Row of one-time-code cells. @experimental */
export const otpInputGroupClasses = otpInputGroupClassName;
/** One one-time-code cell. Its joined corners use physical `l`/`r` sides. @experimental */
export const otpInputCellClasses = otpInputCellClassName;
/** Dash between groups of one-time-code cells. @experimental */
export const otpInputSeparatorClasses = otpInputSeparatorClassName;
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
export const commandPanelRecipe = searchModalContentVariants;
/** Search row at the top of a command palette. @experimental */
export const commandInputRowRecipe = searchModalInputVariants;
/** Scrolling list of a command palette. @experimental */
export const commandListRecipe = searchModalBodyVariants;
/** Group heading in a command palette. @experimental */
export const commandGroupLabelRecipe = searchModalGroupLabelVariants;
/** Footer with key hints under a command palette. @experimental */
export const commandFooterRecipe = searchModalFooterVariants;
/**
 * One command palette row (`active`, `disabled`). On a behaviors part add
 * `data-highlighted:` and `data-disabled:` classes, since the variants are booleans. @experimental
 */
export const commandItemRecipe = searchModalItemVariants;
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
/** Chat composer box around the editor (`withContext`, `disabled`). @experimental */
export const chatInputBoxRecipe = chatInputBoxVariants;
/** Chat composer text area. @experimental */
export const chatInputTextareaRecipe = chatInputTextareaVariants;
/** Filter condition chip (`error`). @experimental */
export const filterChipRecipe = filterChipVariants;
/** Attribute, operator or value text inside a filter chip (`variant`, `error`). @experimental */
export const filterChipSegmentRecipe = filterChipSegmentVariants;
/** Check box, by `data-state` (`checked`, `indeterminate`, `unchecked`), holding a `Check` or `Minus` icon. @experimental */
export const checkboxClasses = checkmarkClassNames;
/** One row of a tree view. @experimental */
export const treeRowRecipe = treeViewRowVariants;
/** Keyboard focus ring for an app-built control (see the focus guideline). @experimental */
export const focusRingClasses =
  'outline-none focus-visible:ring-3 focus-visible:ring-focus-primary';
// tailwind-merge doesn't know the DS radius steps and `icon-*`. `utils/cn` stays without them: DS
// components rely on it as it is.
const merge = extendTailwindMerge<'icon'>({
  extend: {
    theme: { radius: [(value: string) => /^\d+$/.test(value)] },
    classGroups: { icon: [{ icon: [() => true] }] },
  },
});

/** Merges class names with Tailwind conflict resolution (clsx + tailwind-merge). @experimental */
export const cn = (...inputs: ClassArray): string => merge(clsx(inputs));
/** Variant props of a recipe: `VariantProps<typeof menuItemRecipe>`. @experimental */
export type { VariantProps } from 'class-variance-authority';
