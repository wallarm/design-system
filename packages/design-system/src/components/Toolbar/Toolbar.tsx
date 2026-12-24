import { type FC, type HTMLAttributes, type Ref, useRef } from 'react';

import { cva } from 'class-variance-authority';

import { useArrowNav } from '../../hooks/useArrowNav';
import type { AccessibleName } from '../../utils/accessibleName';
import { cn } from '../../utils/cn';
import { mergeRefs } from '../../utils/mergeRefs';
import { type TestableProps, TestIdProvider } from '../../utils/testId';
import { ToolbarContext } from './ToolbarContext';

const toolbarVariants = cva('flex items-center gap-4', {
  variants: {
    orientation: { horizontal: '', vertical: 'flex-col items-stretch' },
    variant: {
      plain: '',
      outline: 'rounded-12 border border-border-primary-light bg-bg-surface-1 p-4',
    },
  },
});
export type ToolbarProps = HTMLAttributes<HTMLDivElement> &
  TestableProps &
  AccessibleName & {
    ref?: Ref<HTMLDivElement>;
    orientation?: 'horizontal' | 'vertical';
    variant?: 'plain' | 'outline';
    loop?: boolean;
  };
/** A named group of actions with one Tab stop and immediate arrow-key navigation. */
export const Toolbar: FC<ToolbarProps> = ({
  ref,
  orientation = 'horizontal',
  variant = 'plain',
  loop = true,
  className,
  children,
  'data-testid': testId,
  ...props
}) => {
  const localRef = useRef<HTMLDivElement>(null);
  useArrowNav(
    localRef,
    ':is(button, a[href]):not([data-scope="toggle-group"], [data-scope="toggle-group"] *)',
    { orientation, loop, clickOnEnter: false },
  );
  return (
    <ToolbarContext.Provider value={orientation}>
      <TestIdProvider value={testId}>
        <div
          data-slot='toolbar'
          {...props}
          role='toolbar'
          aria-orientation={orientation}
          ref={mergeRefs(localRef, ref)}
          data-testid={testId}
          data-orientation={orientation}
          data-variant={variant}
          className={cn(toolbarVariants({ orientation, variant }), className)}
        >
          {children}
        </div>
      </TestIdProvider>
    </ToolbarContext.Provider>
  );
};
Toolbar.displayName = 'Toolbar';
