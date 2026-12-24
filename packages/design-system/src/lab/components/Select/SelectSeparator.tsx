import type { FC } from 'react';

import { select } from '@wallarm-org/behaviors';
import { SelectSeparator as SeparatorPart, useNearest } from '@wallarm-org/behaviors/react';

import {
  SelectSeparator as DsSelectSeparator,
  type SelectSeparatorProps,
} from '../../../components/Select/SelectSeparator';
import { useTestId } from '../../../utils/testId';

export type { SelectSeparatorProps };

/**
 * The DS `SelectSeparator` (its `<hr>` and classes). In a Select it is the kernel `separator`
 * part: `role="none"` and `aria-hidden`, as a listbox holds only options and groups (DS: an
 * implicit `role=separator` inside the listbox; `select-api` in MIGRATION.md). Outside one, as DS
 * renders it alone, the DS part as it is.
 */
export const SelectSeparator: FC<SelectSeparatorProps> = props => {
  const testId = useTestId('separator');
  const inSelect = useNearest(select) !== undefined;
  if (!inSelect) return <DsSelectSeparator {...props} />;
  return (
    <SeparatorPart asChild data-testid={testId}>
      <DsSelectSeparator {...props} />
    </SeparatorPart>
  );
};

SelectSeparator.displayName = 'SelectSeparator';
