import { isValidElement, type ReactNode } from 'react';

/** Whether `value` is something React renders: text, a number, an element, nothing, or a list of them. */
export const isNode = (value: unknown): value is ReactNode =>
  value === null ||
  value === undefined ||
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'boolean' ||
  isValidElement(value) ||
  (Array.isArray(value) && value.every(isNode));
