import type { FC, HTMLAttributes, PropsWithChildren, Ref } from 'react';

import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../utils/testId';

// The element rules live in theme/components/prose.css under the internal `typeset` classes.
const proseVariants = cva('typeset', {
  variants: {
    size: {
      default: '',
      compact: 'typeset-compact',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

type ProseVariantProps = VariantProps<typeof proseVariants>;

interface ProseBaseProps {
  ref?: Ref<HTMLDivElement>;
  /** Render the child element as the root instead of a `div`. */
  asChild?: boolean;
  /** `compact` tightens the gaps and flattens the headings for a narrow column. */
  size?: NonNullable<ProseVariantProps['size']>;
}

export type ProseProps = HTMLAttributes<HTMLDivElement> &
  ProseBaseProps &
  PropsWithChildren &
  TestableProps;

/** Typography for markup that cannot carry classes: rendered Markdown, CMS HTML. */
export const Prose: FC<ProseProps> = ({
  ref,
  asChild = false,
  size = 'default',
  className,
  children,
  ...props
}) => {
  const Comp = asChild ? Slot : 'div';

  return (
    <TestIdProvider value={props['data-testid']}>
      <Comp
        {...props}
        ref={ref}
        data-slot='prose'
        className={cn(proseVariants({ size }), className)}
      >
        {children}
      </Comp>
    </TestIdProvider>
  );
};

Prose.displayName = 'Prose';
