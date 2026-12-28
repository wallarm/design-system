import { type ComponentPropsWithRef, type ReactElement, useContext } from 'react';

import { TestIdProvider as KernelTestIdProvider } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { ScrollAreaPartsContext } from './ScrollAreaRoot';

export interface ScrollAreaContentProps extends ComponentPropsWithRef<'div'>, TestableProps {}

/**
 * The scrolled content. `min-width: fit-content` always, as Zag's (O3, not fixed). Its children
 * keep the cascade around the area, the kernel one too (#4).
 */
export const ScrollAreaContent = ({
  className,
  children,
  ...props
}: ScrollAreaContentProps): ReactElement => {
  const { parts, outer } = useContext(ScrollAreaPartsContext);
  return (
    <parts.Content {...props} className={cn('min-w-fit', 'h-full outline-none', className)}>
      <KernelTestIdProvider value={outer}>{children}</KernelTestIdProvider>
    </parts.Content>
  );
};

ScrollAreaContent.displayName = 'ScrollAreaContent';
