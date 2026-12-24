import { type FC, type ReactNode, useId } from 'react';

import { Menu } from '@ark-ui/react/menu';

import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { DropdownMenuContext, useDropdownMenuContext } from './DropdownMenuContext';

interface DropdownMenuProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  /** Virtual anchor point for positioning without a trigger element */
  anchorPoint?: { x: number; y: number };
  /** Override default positioning config */
  positioning?: Menu.RootProps['positioning'];
  /** Programmatically control which item is highlighted */
  highlightedValue?: string | null;
  /** Callback when the highlighted item changes (e.g. on mouse hover) */
  onHighlightChange?: (details: Menu.HighlightChangeDetails) => void;
  /** Whether selecting an item closes the menu (default true) */
  closeOnSelect?: boolean;
  /** Whether to close the menu when clicking/interacting outside (default true) */
  closeOnInteractOutside?: boolean;
  /**
   * Called when another layer asks this menu to dismiss — e.g. a layer below it in the stack is
   * removed. Call `event.preventDefault()` to keep the menu open.
   */
  onRequestDismiss?: Menu.RootProps['onRequestDismiss'];
  /**
   * Override the trigger element's id. Pass the same id to another
   * compound component's `ids.trigger` (e.g. `Tooltip`, `Popover`) to
   * compose their triggers on one element via nested `asChild` without an
   * extra wrapper node — otherwise the outer trigger's id wins and the
   * other component can't find its own anchor.
   */
  ids?: Menu.RootProps['ids'];
}

const ROOT_POSITIONING: Menu.RootProps['positioning'] = {
  placement: 'bottom-start',
  gutter: 4,
  overflowPadding: 4,
};

const SUB_POSITIONING: Menu.RootProps['positioning'] = {
  placement: 'right-start',
  gutter: 4,
  offset: { crossAxis: -9 },
};

export const DropdownMenu: FC<DropdownMenuProps> = ({
  children,
  open,
  defaultOpen,
  onOpenChange,
  anchorPoint,
  positioning,
  highlightedValue,
  onHighlightChange,
  closeOnSelect,
  closeOnInteractOutside,
  ids,
  'data-testid': testIdProp,
  ...props
}) => {
  const inheritedTestId = useTestId();
  const testId = testIdProp ?? inheritedTestId;
  const parent = useDropdownMenuContext();
  const isNested = parent !== null;

  const defaultPositioning = isNested ? SUB_POSITIONING : ROOT_POSITIONING;

  const handleOpenChange = (details: Menu.OpenChangeDetails) => {
    onOpenChange?.(details.open);
  };

  const id = useId();
  const contentId = ids?.content ?? `menu:${id}:content`;
  const ctx = { isNested: true };
  const handleHighlightChange = (details: Menu.HighlightChangeDetails) => {
    // Zag scrolls the outer content; the inner list owns overflow in this composition.
    const items = document.getElementById(contentId)?.querySelectorAll<HTMLElement>('[data-value]');
    const item =
      items &&
      Array.from(items).find(element => element.dataset.value === details.highlightedValue);
    item?.scrollIntoView({ block: 'nearest' });
    onHighlightChange?.(details);
  };

  const root = (
    <Menu.Root
      {...props}
      id={id}
      positioning={positioning ?? defaultPositioning}
      {...(anchorPoint != null && { anchorPoint })}
      {...(highlightedValue != null && { highlightedValue })}
      {...(closeOnSelect != null && { closeOnSelect })}
      {...(closeOnInteractOutside != null && { closeOnInteractOutside })}
      onHighlightChange={handleHighlightChange}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={handleOpenChange}
      ids={ids}
      lazyMount
      unmountOnExit
    >
      {children}
    </Menu.Root>
  );

  return (
    <DropdownMenuContext.Provider value={ctx}>
      <TestIdProvider value={testId}>{root}</TestIdProvider>
    </DropdownMenuContext.Provider>
  );
};

DropdownMenu.displayName = 'DropdownMenu';
