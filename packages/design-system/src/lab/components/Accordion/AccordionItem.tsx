import type { ComponentPropsWithRef, FC } from 'react';
import { AccordionItem as ItemPart } from '@wallarm-org/behaviors/react';
import { accordionItemVariants } from '../../../components/Accordion/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider, useTestId } from '../../../utils/testId';
import { AccordionItemContext, useAccordionContext } from './AccordionContext';

export interface AccordionItemProps
  extends Omit<ComponentPropsWithRef<'div'>, 'value'>,
    TestableProps {
  value: string;
  disabled?: boolean;
  asChild?: boolean;
}

export const AccordionItem: FC<AccordionItemProps> = ({
  value,
  disabled = false,
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const { variant } = useAccordionContext();
  const testId = useTestId(`item-${value}`, ownTestId);

  return (
    <AccordionItemContext value={{ value, disabled }}>
      <TestIdProvider value={testId}>
        <ItemPart
          {...props}
          value={value}
          disabled={disabled}
          data-testid={testId}
          className={cn(accordionItemVariants({ variant }), className)}
        />
      </TestIdProvider>
    </AccordionItemContext>
  );
};

AccordionItem.displayName = 'AccordionItem';
