import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

/** Keep color fades at hover timing while the press scale uses its own timing. */
export const choiceControlMotionClassNames = cn(
  'group/choice transition-[background-color,border-color,box-shadow,scale]',
  'duration-[var(--transition-duration-hover),var(--transition-duration-hover),var(--transition-duration-hover),var(--transition-duration-press)]',
  'ease-[var(--ease-out),var(--ease-out),var(--ease-out),var(--ease-out-strong)]',
  'motion-safe:[&[data-active]:not([data-disabled]):not([data-readonly])]:scale-90',
  'motion-reduce:transition-none',
);

/** Persistent decorative indicators enter slowly and leave quickly. */
export const choiceIndicatorVariants = cva(
  'scale-60 opacity-0 transition-[opacity,scale] duration-fade-exit ease-out motion-reduce:transition-none',
  {
    variants: {
      state: {
        checked:
          'group-data-[state=checked]/choice:scale-100 group-data-[state=checked]/choice:opacity-100 group-data-[state=checked]/choice:duration-fade',
        indeterminate:
          'group-data-[state=indeterminate]/choice:scale-100 group-data-[state=indeterminate]/choice:opacity-100 group-data-[state=indeterminate]/choice:duration-fade',
      },
    },
    defaultVariants: { state: 'checked' },
  },
);

/** The box of a checkbox: `data-state` checked, indeterminate or unchecked. */
export const checkmarkClassNames = cn(
  choiceControlMotionClassNames,
  // Layout
  'my-2 flex items-center justify-center self-start',
  // Dimensions
  'h-16 w-16',
  // Visual
  'overlay relative rounded-4 shadow-xs data-focus-visible:ring-3',
  // Icon
  '[&_svg]:pointer-events-none [&_svg]:icon-sm [&_svg]:shrink-0 [&_svg]:text-icon-primary-alt',
  // States ---- unchecked
  'border border-border-primary bg-bg-surface-3',
  // States ---- unchecked hover
  '[&[data-hover]:not([data-active]):not([data-state=checked]):not([data-state=indeterminate])]:bg-states-primary-hover',
  // States ---- unchecked active
  '[&[data-active]:not([data-state=checked]):not([data-state=indeterminate])]:bg-states-primary-pressed',
  // States ---- unchecked focus
  '[&[data-focus-visible]:not([data-state=checked]):not([data-state=indeterminate])]:ring-focus-primary',
  // States ---- checked or indeterminate
  'data-[state=checked]:bg-bg-fill-brand',
  'data-[state=checked]:border-bg-fill-brand',
  'data-[state=checked]:border-none',
  'data-[state=indeterminate]:bg-bg-fill-brand',
  'data-[state=indeterminate]:border-bg-fill-brand',
  'data-[state=indeterminate]:border-none',
  // States ---- checked or indeterminate hover
  '[&[data-hover]:not([data-active]):is([data-state=checked])]:overlay-states-on-fill-hover',
  '[&[data-hover]:not([data-active]):is([data-state=indeterminate])]:overlay-states-on-fill-hover',
  // States ---- checked or indeterminate active
  '[&[data-active][data-state=checked]]:overlay-states-on-fill-pressed',
  '[&[data-active][data-state=indeterminate]]:overlay-states-on-fill-pressed',
  // States ---- checked or indeterminate focus
  '[&[data-focus-visible][data-state=checked]]:ring-focus-brand',
  '[&[data-focus-visible][data-state=indeterminate]]:ring-focus-brand',
);
