import { type FC, useContext } from 'react';

import { useTestId } from '../../utils/testId';
import { Separator, type SeparatorProps } from '../Separator';
import { ToolbarContext } from './ToolbarContext';

export interface ToolbarSeparatorProps extends Omit<
  SeparatorProps,
  'orientation' | 'variant' | 'decorative'
> {}
export const ToolbarSeparator: FC<ToolbarSeparatorProps> = ({
  spacing = 4,
  'data-testid': testIdProp,
  ...props
}) => {
  const orientation = useContext(ToolbarContext);
  const testId = useTestId('separator', testIdProp);
  return (
    <Separator
      {...props}
      decorative={false}
      spacing={spacing}
      orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'}
      data-slot='toolbar-separator'
      data-testid={testId}
    />
  );
};
ToolbarSeparator.displayName = 'ToolbarSeparator';
