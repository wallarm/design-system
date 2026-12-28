import type { ComponentPropsWithRef, FC } from 'react';

import type {
  AccordionHeadingLevel,
  ChangeDetails,
  DisclosureReason,
} from '@wallarm-org/behaviors';
import { AccordionRoot } from '@wallarm-org/behaviors/react';

import type { AccordionVariant } from '../../../components/Accordion/AccordionContext';
import { accordionRootVariants } from '../../../components/Accordion/classes';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { AccordionContext } from './AccordionContext';

/** Why the open items change: a trigger press, mostly; also find in page and a controller's write. */
export type AccordionValueChangeReason = DisclosureReason;
export type AccordionValueChangeDetails = ChangeDetails<AccordionValueChangeReason>;

interface AccordionBaseProps
  extends Omit<ComponentPropsWithRef<'div'>, 'defaultValue' | 'onChange'>, TestableProps {
  variant?: AccordionVariant;
  /** Disables every item. */
  disabled?: boolean;
  /** `aria-level` of each header. Defaults to 3. */
  headingLevel?: AccordionHeadingLevel;
  asChild?: boolean;
}

export interface AccordionSingleProps extends AccordionBaseProps {
  multiple?: false;
  /** The open item; `null` opens none. */
  value?: string | null;
  defaultValue?: string | null;
  /** Called before the change; `details.cancel()` keeps the current item. */
  onValueChange?: (value: string | null, details: AccordionValueChangeDetails) => void;
  /** The open item can be closed, leaving none. Defaults to `true`. */
  collapsible?: boolean;
}

export interface AccordionMultipleProps extends AccordionBaseProps {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[], details: AccordionValueChangeDetails) => void;
  /** Multiple items always close. */
  collapsible?: undefined;
}

export type AccordionProps = AccordionSingleProps | AccordionMultipleProps;

const toList = (value: string | string[] | null | undefined) =>
  value === undefined
    ? undefined
    : value === null
      ? []
      : typeof value === 'string'
        ? [value]
        : value;

/** Accordion on the behaviors `accordion` primitive, styled as `components/Accordion`. */
export const Accordion: FC<AccordionProps> = accordionProps => {
  const {
    variant = 'primary',
    multiple = false,
    collapsible = true,
    value,
    defaultValue,
    // Kept out of `props`: handleValueChange calls it through the narrowed `accordionProps`.
    onValueChange: _onValueChange,
    className,
    'data-testid': testId,
    ...props
  } = accordionProps;
  const handleValueChange = (next: string[], details: AccordionValueChangeDetails) => {
    if (accordionProps.multiple) accordionProps.onValueChange?.(next, details);
    else accordionProps.onValueChange?.(next[0] ?? null, details);
  };

  return (
    <TestIdProvider value={testId}>
      <AccordionContext value={{ variant }}>
        <AccordionRoot
          {...props}
          // Ark's natively disabled triggers (the primitive's default is UI SDK's focusable ones).
          focusableWhenDisabled={false}
          // Ark keeps closed panels mounted (the primitive's default is UI SDK's: they leave).
          keepMounted
          data-testid={testId}
          data-variant={variant}
          className={cn(accordionRootVariants(), className)}
          multiple={multiple}
          collapsible={collapsible}
          value={toList(value)}
          defaultValue={toList(defaultValue)}
          onValueChange={handleValueChange}
        />
      </AccordionContext>
    </TestIdProvider>
  );
};

Accordion.displayName = 'Accordion';
