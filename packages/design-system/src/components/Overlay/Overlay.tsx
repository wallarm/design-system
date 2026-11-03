import type { FC, HTMLAttributes, Ref } from 'react';

import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';
import { overlayClassNames } from './classes';

type OverlayProps = Omit<HTMLAttributes<HTMLDivElement>, 'className'> &
  TestableProps & {
    ref?: Ref<HTMLDivElement>;
  };

export const Overlay: FC<OverlayProps> = props => (
  <div {...props} className={cn(overlayClassNames)} />
);

Overlay.displayName = 'Overlay';
