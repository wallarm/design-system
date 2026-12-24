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
      className={cn('absolute end-0 bottom-0 h-(--corner-height) w-(--corner-width)', className)}
    />
  );
};

ScrollAreaCorner.displayName = 'ScrollAreaCorner';
