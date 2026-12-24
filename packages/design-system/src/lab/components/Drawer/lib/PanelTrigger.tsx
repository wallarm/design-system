import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';

import { type TestableProps, useTestId } from '../../../../utils/testId';
import { usePanel } from './PanelContext';

/** `id` is the kernel's (the root `id` seeds it); `value` is the native button attribute only. */
export interface PanelTriggerProps
  extends
    Omit<ComponentPropsWithRef<'button'>, 'children' | 'color' | 'id' | 'value'>,
    TestableProps {
  children: ReactNode;
  asChild?: boolean;
  /** A real `<button>`'s `value` DOM attribute is always a string at runtime. */
  value?: string;
}

/** The button that toggles the panel. */
export function PanelTrigger({
  'data-testid': testIdProp,
  ...props
}: PanelTriggerProps): ReactElement {
  const { parts } = usePanel();
  const testId = useTestId('trigger', testIdProp);
  return <parts.Trigger {...props} data-testid={testId} />;
}

PanelTrigger.displayName = 'PanelTrigger';
