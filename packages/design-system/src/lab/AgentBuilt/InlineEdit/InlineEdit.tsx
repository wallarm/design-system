import type { ComponentProps } from 'react';
import { cn } from '../../../recipes';
import { inlineEditClasses } from './classes';
import { InlineEditParts } from './parts';

export type InlineEditProps = ComponentProps<typeof InlineEditParts.Root>;

export function InlineEdit({ className, ...props }: InlineEditProps) {
  return <InlineEditParts.Root {...props} className={cn(inlineEditClasses, className)} />;
}
