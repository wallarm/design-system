import type { FC, ReactNode } from 'react';
import type {
  ChangeDetails,
  MenuHighlightReason,
  MenuReason,
  PositionOptions,
} from '@wallarm-org/behaviors';
import { MenuRoot } from '@wallarm-org/behaviors/react';
import { type TestableProps, TestIdProvider, useTestId } from '../../utils/testId';
import { DropdownMenuContext, useDropdownMenuContext } from './DropdownMenuContext';

export type DropdownMenuChangeDetails = ChangeDetails<MenuReason>;
export type DropdownMenuHighlightDetails = ChangeDetails<MenuHighlightReason>;

export interface DropdownMenuProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onOpenChange?: (open: boolean, details: DropdownMenuChangeDetails) => void;
  /**
   * Kept for the DS API; does nothing. Ark's menu was measured not modal (no `inert`, no scroll
   * lock), and the lab builds no modality (see API.md).
   */
  modal?: boolean;
  /** Virtual anchor point for positioning without a trigger element */
  anchorPoint?: { x: number; y: number };
  /** Where the content sits. When given, it replaces the default (root or submenu). */
  positioning?: PositionOptions;
  /** Programmatically control which item is highlighted; `null` leaves it uncontrolled, as the DS. */
  highlightedValue?: string | null;
  /** Called before the highlight moves (e.g. on mouse hover); `details.cancel()` keeps it. */
  onHighlightChange?: (value: string | null, details: DropdownMenuHighlightDetails) => void;
  /** Whether selecting an item closes the menu (default true) */
  closeOnSelect?: boolean;
  /** Whether to close the menu when clicking/interacting outside (default true) */
  closeOnInteractOutside?: boolean;
}

// components/DropdownMenu's defaults.
const ROOT_POSITIONING: PositionOptions = {
  placement: 'bottom-start',
  gutter: 4,
  overflowPadding: 4,
};

const SUB_POSITIONING: PositionOptions = {
  placement: 'right-start',
  gutter: 4,
  offset: { crossAxis: -9 },
};

const NESTED = { isNested: true };

/**
 * DropdownMenu on the behaviors `menu` primitive, styled as `components/DropdownMenu`. Renders no
 * element. Inside another DropdownMenu it is a submenu, opened by its DropdownMenuTriggerItem.
 */
export const DropdownMenu: FC<DropdownMenuProps> = ({
  children,
  highlightedValue,
  positioning,
  modal: _modal,
  'data-testid': testIdProp,
  ...options
}) => {
  const inheritedTestId = useTestId();
  const testId = testIdProp ?? inheritedTestId;
  const isNested = useDropdownMenuContext() !== null;

  return (
    <DropdownMenuContext value={NESTED}>
      <TestIdProvider value={testId}>
        <MenuRoot
          {...options}
          data-testid={testId}
          highlightedValue={highlightedValue ?? undefined}
          positioning={positioning ?? (isNested ? SUB_POSITIONING : ROOT_POSITIONING)}
        >
          {children}
        </MenuRoot>
      </TestIdProvider>
    </DropdownMenuContext>
  );
};

DropdownMenu.displayName = 'DropdownMenu';
