import type { ComponentProps } from 'react';
import { useTestId } from '@wallarm-org/behaviors/react';
import { cn } from '../../../recipes';
import { inlineEditPreviewClasses } from './classes';
import { InlineEditParts } from './parts';

export type InlineEditPreviewProps = ComponentProps<typeof InlineEditParts.Preview> & {
  /** Shown while the value is empty. */
  placeholder?: string | undefined;
};

/** Shows the value, the placeholder when it's empty, or the consumer's children. */
export function InlineEditPreview({
  className,
  placeholder,
  children,
  ...props
}: InlineEditPreviewProps) {
  const testId = useTestId('preview');
  const value = InlineEditParts.useRoot(state => state.value);
  return (
    <InlineEditParts.Preview
      data-testid={testId}
      {...props}
      className={cn(inlineEditPreviewClasses, className)}
    >
      {children ?? (value || placeholder)}
    </InlineEditParts.Preview>
  );
}
