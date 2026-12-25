import { type FC, type HTMLAttributes, type Ref, useContext } from 'react';

import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { type TestableProps, useTestId } from '../../utils/testId';
import { ToolbarContext } from './ToolbarContext';

const toolbarGroupVariants = cva('flex items-center gap-4', {
  variants: { orientation: { horizontal: '', vertical: 'flex-col items-stretch' } },
});
export interface ToolbarGroupProps extends HTMLAttributes<HTMLDivElement>, TestableProps {
  ref?: Ref<HTMLDivElement>;
}
export const ToolbarGroup: FC<ToolbarGroupProps> = ({
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const orientation = useContext(ToolbarContext);
  const testId = useTestId('group', testIdProp);
  return (
    <div
      {...props}
      role='group'
      data-slot='toolbar-group'
      data-testid={testId}
      className={cn(toolbarGroupVariants({ orientation }), className)}
    />
  );
};
ToolbarGroup.displayName = 'ToolbarGroup';
