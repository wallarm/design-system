import { cn } from '../../../utils/cn';
import type { ChatItemAttributes } from '../model/model';

/** An item's `attributes` first, then the DS's own props (they win); `className` merges. */
export const withItemAttributes = <const P extends object>(
  attributes: ChatItemAttributes | undefined,
  own: P,
): ChatItemAttributes & P => {
  if (!attributes) return own as ChatItemAttributes & P;
  const className =
    cn(attributes.className, (own as { className?: string }).className) || undefined;
  return { ...attributes, ...own, ...(className && { className }) };
};
