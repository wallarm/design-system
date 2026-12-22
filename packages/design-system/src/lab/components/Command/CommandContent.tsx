import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { Portal } from '@wallarm-org/behaviors/react';
import { commandContentVariants } from '../../../components/Command/classes';
import { Overlay } from '../../../components/Overlay/Overlay';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { usePortalContainer } from '../Popover/usePortalContainer';
import { dialogParts } from './parts';

/** `id` is the kernel's. */
export interface CommandContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'id'>,
    TestableProps {
  children: ReactNode;
}

// One above its backdrop at every level (SM-B12; DS: a fixed 41 under a nested backdrop).
const positionerClasses = cn(
  'fixed inset-0',
  'z-[calc(var(--drawer-overlay-z-index)+(var(--layer-index,0)*var(--drawer-level-ratio))+1)]',
  'flex items-start justify-center pt-[10vh]',
);

/**
 * The portal, the backdrop, the positioner and the dialog (`aria-label` "Search" unless the author
 * names it, SM-B7). Initial focus goes to the first tabbable, the input; Tab stays on it (S2).
 */
export function CommandContent({
  children,
  className,
  'aria-label': ariaLabel = 'Search',
  'data-testid': testIdProp,
  ...rest
}: CommandContentProps): ReactElement | null {
  const testId = useTestId('content', testIdProp);
  const container = usePortalContainer();
  if (container === undefined) return null;

  return (
    <Portal container={container}>
      <dialogParts.Backdrop asChild>
        <Overlay />
      </dialogParts.Backdrop>
      <dialogParts.Positioner className={positionerClasses}>
        <dialogParts.Content
          {...rest}
          aria-label={ariaLabel}
          data-testid={testId}
          className={cn(commandContentVariants(), className)}
        >
          {children}
        </dialogParts.Content>
      </dialogParts.Positioner>
    </Portal>
  );
}

CommandContent.displayName = 'CommandContent';
