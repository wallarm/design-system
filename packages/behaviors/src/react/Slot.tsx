import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';

import { devError } from '#dev';

import { mergeProps, useMergedRefOf } from './mergeProps';

/** @experimental */
export interface SlotProps {
  /** One React element; anything else throws `WDS-B027`. */
  children: ReactNode;
  [prop: string]: unknown;
}

/**
 * Renders its only child with the slot's props merged in (`asChild`): the child's handlers run
 * first, classNames concatenate, refs merge (React 19 keeps the child's ref in `props.ref`).
 * @stable
 */
export function Slot({ children, ref, ...slotProps }: SlotProps): ReactElement {
  const child = isValidElement<Record<string, unknown>>(children) ? children : undefined;
  const mergedRef = useMergedRefOf(ref, child?.props.ref);
  if (!child) throw devError('WDS-B027', '[behaviors] asChild needs a single React element child.');
  return cloneElement(child, { ...mergeProps(slotProps, child.props), ref: mergedRef });
}

Slot.displayName = 'Slot';
