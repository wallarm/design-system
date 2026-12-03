import { createContext, useContext } from 'react';

const TestIdContext = createContext<string | undefined>(undefined);

/**
 * Sets the base `data-testid` of a compound tree; a root passes its own `data-testid` prop.
 * @stable
 */
export const TestIdProvider = TestIdContext.Provider;

/**
 * `useTestId('item')` → `"{base}--item"`; `useTestId('item', own)` → `own` when defined;
 * `useTestId()` → the base. `undefined` without a base, so the DOM stays clean.
 * @stable
 */
export function useTestId(slot?: string, override?: string): string | undefined {
  const base = useContext(TestIdContext);
  if (override !== undefined) return override;
  if (!base) return undefined;
  return slot ? `${base}--${slot}` : base;
}
