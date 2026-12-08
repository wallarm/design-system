// `@wallarm-org/design-system/recipes`: the DS look as plain class strings and cva recipes, with
// no Ark or Zag behind them, so an app (or an agent) can build a missing component on
// `@wallarm-org/behaviors` and still look like the DS. Aliases only, plus `focusRingClasses` and `cn`.
// The names are public API: `recipes.test.ts` snapshots them, and `parse-recipes.ts` reads the
// one-line JSDoc of each export as its visual role (keep one `const` per export, JSDoc first line).

import { type ClassArray, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { badgeVariants } from '../components/Badge/classes';
import { buttonVariants } from '../components/Button/classes';
import { buttonBaseVariants } from '../components/ButtonBase/classes';
import { cardVariants } from '../components/Card/classes';
import { checkmarkClassNames } from '../components/Checkmark/classes';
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
import { inputVariants } from '../components/Input/classes';
import { inputGroupAddonVariants, inputGroupVariants } from '../components/InputGroup/classes';
import { kbdVariants } from '../components/Kbd/classes';
import { overlayClassNames } from '../components/Overlay/classes';
import { popoverSurfaceClassNames } from '../components/Popover/classes';
import {
  scrollAreaScrollbarThumbVariants,
  scrollAreaScrollbarVariants,
} from '../components/ScrollArea/classes';
import {
  segmentedControlIndicatorClassNames,
  segmentedControlItemClassNamesBase,
  segmentedControlVariants,
} from '../components/SegmentedControl/classes';
import { separatorVariants } from '../components/Separator/classes';
import { skeletonVariants } from '../components/Skeleton/classes';
import {
  sliderRangeClassNames,
  sliderThumbClassNames,
  sliderTrackClassNames,
} from '../components/Slider/classes';
import { tableContainerVariants } from '../components/Table/classes';
import {
  tabsListIndicatorVariants,
  tabsListVariants,
  tabsTriggerVariants,
} from '../components/Tabs/classes';
import { tagVariants } from '../components/Tag/classes';
import { textareaHeightVariants, textareaPaddingVariants } from '../components/Textarea/classes';
import { tooltipContentVariants } from '../components/Tooltip/classes';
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
/** One row of a menu or listbox (`variant`: default, brand, destructive). @experimental */
export const menuItemRecipe = dropdownMenuItemVariants;
/** Check or radio indicator slot inside a menu row. @experimental */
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
