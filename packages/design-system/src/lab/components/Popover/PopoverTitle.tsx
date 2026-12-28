import type { ComponentPropsWithRef, FC } from 'react';

import { PopoverTitle as TitlePart } from '@wallarm-org/behaviors/react';

import { type TestableProps, useTestId } from '../../../utils/testId';

/** `id` is the kernel's: the content's `aria-labelledby` names it while the title renders. */
export interface PopoverTitleProps extends Omit<ComponentPropsWithRef<'h2'>, 'id'>, TestableProps {
  asChild?: boolean;
}

/** The heading that names the content (Ark `Popover.Title`); unstyled, an `h2` by default. */
export const PopoverTitle: FC<PopoverTitleProps> = ({ 'data-testid': testIdProp, ...props }) => (
  <TitlePart {...props} data-testid={useTestId('title', testIdProp)} />
);

PopoverTitle.displayName = 'PopoverTitle';
