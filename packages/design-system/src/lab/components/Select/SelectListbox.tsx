import type { FC, ReactNode } from 'react';

import { select } from '@wallarm-org/behaviors';
import { usePart } from '@wallarm-org/behaviors/react';

import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';

interface SelectListboxProps {
  children?: ReactNode;
  /** The list's name when it isn't the trigger's (a Field's label). */
  'aria-labelledby'?: string;
  /** Merged over the column (`flex flex-col gap-1`). */
  className?: string;
}

/**
 * @internal The kernel's List: the listbox (a tree with levels) inside the popup, which keeps a
 * header, a footer and status rows beside it (DS keeps them in its listbox; select-api #9).
 * `data-slot="select-listbox"`; `{select}--listbox`.
 */
export const SelectListbox: FC<SelectListboxProps> = ({ children, className, ...props }) => {
  const testId = useTestId('listbox');
  return usePart(
    select,
    'list',
    {},
    {
      ...props,
      'data-testid': testId,
      className: cn('flex flex-col gap-1 outline-none', className),
      children,
    },
    'div',
    'select-listbox',
  );
};

SelectListbox.displayName = 'SelectListbox';
