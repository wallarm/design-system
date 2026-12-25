import { type FC, type ReactNode, useId } from 'react';

import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { Button, type ButtonProps } from '../Button';
import { Tooltip, TooltipTrigger, TooltipContent } from '../Tooltip';

// The pressed and open fill follows the surface: `neutral-alt` is the colour for a dark bar.
const toolbarButtonVariants = cva('', {
  variants: {
    surface: {
      default: 'aria-pressed:bg-states-primary-active data-[state=open]:bg-states-primary-active',
      alt: 'aria-pressed:bg-states-primary-alt-active data-[state=open]:bg-states-primary-alt-active',
    },
  },
});
export interface ToolbarButtonProps extends Omit<ButtonProps, 'size'> {
  tooltip?: ReactNode;
}
/** Compact action button. Give icon-only actions an aria-label; tooltip content can include a Kbd hint. */
export const ToolbarButton: FC<ToolbarButtonProps> = ({
  tooltip,
  id,
  className,
  'data-testid': testIdProp,
  variant = 'ghost',
  color = 'neutral',
  ...props
}) => {
  const testId = useTestId('button', testIdProp);
  const autoId = useId();
  const triggerId = id ?? autoId;
  const button = (
    <Button
      data-slot='toolbar-button'
      {...props}
      id={triggerId}
      data-testid={testId}
      variant={variant}
      color={color}
      size='small'
      type='button'
      className={cn(
        toolbarButtonVariants({ surface: color === 'neutral-alt' ? 'alt' : 'default' }),
        className,
      )}
    />
  );
  return tooltip === undefined ? (
    button
  ) : (
    <Tooltip ids={{ trigger: triggerId }} data-testid={testId}>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
};
ToolbarButton.displayName = 'ToolbarButton';
