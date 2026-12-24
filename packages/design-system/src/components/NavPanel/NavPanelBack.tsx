import type { ButtonHTMLAttributes, FC, ReactNode, Ref } from 'react';

import { CornerUpLeft } from '../../icons';
import { cn } from '../../utils/cn';
import { useTestId } from '../../utils/testId';
import { Text } from '../Text';
import { navPanelItemVariants } from './classes';

export interface NavPanelBackProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
}

export const NavPanelBack: FC<NavPanelBackProps> = ({ ref, className, children, ...props }) => {
  const testId = useTestId('back');

  return (
    <button
      {...props}
      ref={ref}
      type='button'
      data-slot='nav-panel-back'
      data-testid={testId}
      className={cn(navPanelItemVariants(), className)}
    >
      <CornerUpLeft size='md' />
      <Text size='sm' truncate>
        Back to {children}
      </Text>
    </button>
  );
};

NavPanelBack.displayName = 'NavPanelBack';
