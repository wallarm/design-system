import type { ComponentPropsWithRef, FC } from 'react';
import { cva } from 'class-variance-authority';
import {
  AccordionHeading as HeadingPart,
  AccordionIndicator as IndicatorPart,
  AccordionTrigger as TriggerPart,
} from '@wallarm-org/behaviors/react';
import {
  accordionIndicatorVariants,
  accordionTriggerTitleVariants,
  accordionTriggerVariants,
} from '../../../components/Accordion/classes';
import { ChevronDown, ChevronRight } from '../../../icons';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { useAccordionContext, useAccordionItemContext } from './AccordionContext';

export interface AccordionTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'disabled' | 'value'>,
    TestableProps {
  asChild?: boolean;
}

// The heading takes the trigger's place in the section grid; the trigger fills it.
const accordionHeadingVariants = cva('', {
  variants: {
    variant: {
      primary: '',
      secondary: '',
      section: 'col-start-1 row-start-1 min-w-0',
    },
  },
  defaultVariants: { variant: 'primary' },
});

/** The header button inside its heading, with the chevron as in `components/Accordion`. */
export const AccordionTrigger: FC<AccordionTriggerProps> = ({
  children,
  className,
  'data-testid': ownTestId,
  ...props
}) => {
  const { variant } = useAccordionContext();
  const { value, disabled } = useAccordionItemContext();
  const testId = useTestId('trigger', ownTestId);
  const headingTestId = useTestId('heading');
  const indicatorTestId = useTestId('indicator');

  const indicator = (
    <IndicatorPart
      value={value}
      disabled={disabled}
      data-testid={indicatorTestId}
      className={cn(accordionIndicatorVariants({ variant }))}
    >
      {variant === 'section' ? <ChevronDown /> : <ChevronRight />}
    </IndicatorPart>
  );
  const title = <span className={cn(accordionTriggerTitleVariants({ variant }))}>{children}</span>;

  return (
    <HeadingPart data-testid={headingTestId} className={cn(accordionHeadingVariants({ variant }))}>
      <TriggerPart
        {...props}
        value={value}
        disabled={disabled}
        data-testid={testId}
        className={cn(accordionTriggerVariants({ variant }), className)}
      >
        {props.asChild ? (
          children
        ) : variant === 'section' ? (
          <>
            {title}
            {indicator}
          </>
        ) : (
          <>
            {indicator}
            {title}
          </>
        )}
      </TriggerPart>
    </HeadingPart>
  );
};

AccordionTrigger.displayName = 'AccordionTrigger';
