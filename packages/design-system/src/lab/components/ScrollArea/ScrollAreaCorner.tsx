import { type ComponentPropsWithRef, type ReactElement, useContext } from 'react';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';
import { ScrollAreaPartsContext } from './ScrollAreaRoot';

export interface ScrollAreaCornerProps extends ComponentPropsWithRef<'div'>, TestableProps {}

/** Where two bars meet: sized only while both axes overflow (`data-state`). */
export const ScrollAreaCorner = ({ className, ...props }: ScrollAreaCornerProps): ReactElement => {
  const { Corner } = useContext(ScrollAreaPartsContext).parts;
  return (
    <Corner
      {...props}
      // Zag's inline placement and size.
      className={cn('absolute bottom-0 end-0 w-(--corner-width) h-(--corner-height)', className)}
    />
  );
};

ScrollAreaCorner.displayName = 'ScrollAreaCorner';
