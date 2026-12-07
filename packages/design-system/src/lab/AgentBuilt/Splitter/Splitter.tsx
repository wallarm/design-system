import type { ComponentProps } from 'react';
import { cn } from '../../../recipes';
import { splitterClasses } from './classes';
import { SplitterParts } from './parts';

export type SplitterProps = ComponentProps<typeof SplitterParts.Root>;

export function Splitter({ className, ...props }: SplitterProps) {
  return <SplitterParts.Root {...props} className={cn(splitterClasses, className)} />;
}
