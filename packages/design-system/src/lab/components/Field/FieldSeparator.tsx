import type { FC } from 'react';

import { useTestId } from '../../../utils/testId';
import { Separator, type SeparatorProps } from '../Separator';

export type FieldSeparatorProps = SeparatorProps;

/** A rule between a field set's groups: the lab Separator (decorative), with the `{id}--separator` test id. */
export const FieldSeparator: FC<FieldSeparatorProps> = props => {
  const testId = useTestId('separator');

  return <Separator {...props} data-testid={testId} />;
};

FieldSeparator.displayName = 'FieldSeparator';
