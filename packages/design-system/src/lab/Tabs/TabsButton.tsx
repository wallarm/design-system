import type { FC, Ref } from 'react';
import { ButtonBase, type ButtonBaseProps } from '../../components/ButtonBase';
import { tabsTriggerVariants } from '../../components/Tabs/classes';
import { useTestId } from '../../utils/testId';

/** A button in the tab bar styled like a trigger (e.g. a "More" menu); not a tab. */
export interface TabsButtonProps extends ButtonBaseProps {
  size?: 'small' | 'medium';
  ref?: Ref<HTMLButtonElement>;
}

export const TabsButton: FC<TabsButtonProps> = ({ children, size = 'medium', ref, ...props }) => {
  const testId = useTestId('button');

  return (
    <ButtonBase
      {...props}
      ref={ref}
      data-testid={testId}
      size={size}
      className={tabsTriggerVariants({ size })}
    >
      {children}
    </ButtonBase>
  );
};

TabsButton.displayName = 'TabsButton';
