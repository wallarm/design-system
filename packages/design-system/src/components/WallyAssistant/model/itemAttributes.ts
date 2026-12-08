import { cn } from '../../../utils/cn';
import type { ChatItemAttributes } from './model';

/** An item's `attributes` first, then the DS's own props (they win); `className` merges. */
export const withItemAttributes = <P extends { className?: string }>(
  attributes: ChatItemAttributes | undefined,
  own: P,
): ChatItemAttributes & P => {
  if (!attributes) return own;
  const className = cn(attributes.className, own.className) || undefined;
  return { ...attributes, ...own, ...(className && { className }) };
};
