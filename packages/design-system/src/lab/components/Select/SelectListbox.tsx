import type { FC, ReactNode } from 'react';

import { select } from '@wallarm-org/behaviors';
import { usePart } from '@wallarm-org/behaviors/react';

import { useTestId } from '../../../utils/testId';

interface SelectListboxProps {
  children?: ReactNode;
  /** The list's name when it isn't the trigger's (a Field's label). */
  'aria-labelledby'?: string;
}

/**
 * @internal The kernel's List: the listbox (a tree with levels) inside the popup, which keeps a
 * header, a footer and status rows beside it (DS keeps them in its listbox; select-api #9).
 * `data-slot="select-listbox"`, as `select-list` is DS's scroll area; `{select}--listbox`.
 */
export const SelectListbox: FC<SelectListboxProps> = ({ children, ...props }) => {
  const testId = useTestId('listbox');
  return usePart(
    select,
    'list',
    {},
    { ...props, 'data-testid': testId, className: 'flex flex-col gap-1 outline-none', children },
    'div',
    'select-listbox',
  );
};

SelectListbox.displayName = 'SelectListbox';
