import type { ComponentPropsWithRef, FC } from 'react';

import { AccordionContent as ContentPart } from '@wallarm-org/behaviors/react';

import {
  accordionContentInnerVariants,
  accordionContentVariants,
} from '../../../components/Accordion/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useAccordionContext, useAccordionItemContext } from './AccordionContext';

export interface AccordionContentProps extends ComponentPropsWithRef<'div'>, TestableProps {
  asChild?: boolean;
}

/** The item's region; with `asChild` the child is the region itself (no inner padding wrapper). */
export const AccordionContent: FC<AccordionContentProps> = ({
  children,
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const { variant } = useAccordionContext();
  const { value, disabled } = useAccordionItemContext();
  const testId = useTestId('content', ownTestId);

  return (
    <ContentPart
      {...props}
      value={value}
      disabled={disabled}
      data-testid={testId}
      className={cn(accordionContentVariants({ variant }), className)}
    >
      {props.asChild ? (
        children
      ) : (
        <div className='overflow-hidden'>
          <div className={cn(accordionContentInnerVariants())}>{children}</div>
        </div>
      )}
    </ContentPart>
  );
};

AccordionContent.displayName = 'AccordionContent';
