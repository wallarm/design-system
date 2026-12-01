import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import { type TestableProps, useTestId } from '../../utils/testId';
import { dialogParts } from './parts';

/** `id` is the kernel's; `value` is the native button attribute only (S3). */
export interface SearchModalTriggerProps
  extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'color' | 'id' | 'value'>,
    TestableProps {
  children: ReactNode;
  /** Render as the child element. */
  asChild?: boolean;
  /** A real `<button>`'s `value` DOM attribute is always a string at runtime. */
  value?: string;
}

/** The button that toggles the search dialog. */
export function SearchModalTrigger({
  'data-testid': testIdProp,
  ...props
}: SearchModalTriggerProps): ReactElement {
  const testId = useTestId('trigger', testIdProp);
  return <dialogParts.Trigger {...props} data-testid={testId} />;
}

SearchModalTrigger.displayName = 'SearchModalTrigger';
