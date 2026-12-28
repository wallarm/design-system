import type { FC, ReactNode } from 'react';

import type {
  ChangeDetails,
  MenuHighlightReason,
  MenuReason,
  PositionOptions,
  VirtualReference,
} from '@wallarm-org/behaviors';
import { MenuRoot } from '@wallarm-org/behaviors/react';

import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { DropdownMenuContext, useDropdownMenuContext } from './DropdownMenuContext';

/**
 * Why it opens or closes: every reason the kernel menu reports, `window-blur`, `anchor-hidden` and
 * an agent's `imperative` included.
 */
export type DropdownMenuOpenChangeReason = MenuReason;
export type DropdownMenuOpenChangeDetails = ChangeDetails<DropdownMenuOpenChangeReason>;
/** Why the highlight moves (`close`: the menu closed; `imperative`: the api without a reason). */
export type DropdownMenuHighlightChangeReason = MenuHighlightReason;
export type DropdownMenuHighlightChangeDetails = ChangeDetails<DropdownMenuHighlightChangeReason>;

export interface DropdownMenuProps extends TestableProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  /** Called before the change; `details.cancel()` keeps the current state. */
  onOpenChange?: (open: boolean, details: DropdownMenuOpenChangeDetails) => void;
  /** Virtual anchor point for positioning without a trigger element */
  anchorPoint?: { x: number; y: number };
  /** What the content is placed against instead of the trigger: an element or a virtual rect. */
  anchor?: Element | VirtualReference | null;
  /** Where the content sits. When given, it replaces the default (root or submenu). */
  positioning?: PositionOptions;
  /** The highlighted item, controlled; `null` is controlled with nothing highlighted (R206). */
  highlightedValue?: string | null;
  /** The item highlighted on mount, uncontrolled. */
  defaultHighlightedValue?: string | null;
  /** Called before the highlight moves (e.g. on mouse hover); `details.cancel()` keeps it. */
  onHighlightChange?: (value: string | null, details: DropdownMenuHighlightChangeDetails) => void;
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
  positioning,
  onOpenChange,
  onHighlightChange,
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
          onOpenChange={onOpenChange}
          onHighlightChange={onHighlightChange}
          data-testid={testId}
          positioning={positioning ?? (isNested ? SUB_POSITIONING : ROOT_POSITIONING)}
          // DS (Ark): an outside press reaches what it hit, and Tab stays in the content.
          modal={false}
          tab='trap'
        >
          {children}
        </MenuRoot>
      </TestIdProvider>
    </DropdownMenuContext>
  );
};

DropdownMenu.displayName = 'DropdownMenu';
