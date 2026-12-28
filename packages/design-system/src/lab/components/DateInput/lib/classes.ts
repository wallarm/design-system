import { cva } from 'class-variance-authority';

import { cn } from '../../../../utils/cn';

// Copied verbatim from DS `TemporalCore/TemporalSegment.tsx:18-45` (that file reaches react-aria).
export const segmentVariants = cva(
  cn('relative text-left outline-none', 'font-sans text-sm tabular-nums', 'focus:outline-none'),
  {
    variants: {
      isPlaceholder: {
        true: 'text-text-secondary',
        false: 'text-text-primary',
      },
      disabled: {
        true: 'cursor-not-allowed',
        false: 'cursor-text hover:bg-states-primary-default-alt',
      },
      type: {
        literal:
          'rounded-2 text-text-primary select-none hover:bg-transparent focus:bg-transparent',
        editable: 'px-1 focus:bg-bg-fill-brand focus:text-text-primary-alt',
      },
    },
    defaultVariants: {
      type: 'editable',
      isPlaceholder: false,
      disabled: false,
    },
  },
);

// Copied verbatim from DS `TemporalCore/TemporalSegmentGroup.tsx:19-31`: the literals DS inserts.
export const literalVariants = cva(
  'relative text-left font-sans text-sm text-text-primary tabular-nums transition-opacity outline-none select-none',
  {
    variants: {
      disabled: {
        true: 'cursor-not-allowed opacity-50',
        false: '',
      },
    },
    defaultVariants: { disabled: false },
  },
);

/** The kernel segment is contenteditable: react-aria's inline `caret-color` as a class (R160). */
export const SEGMENT_LAB_CLASSES = 'caret-transparent outline-none';

/**
 * A segment's classes as DS draws it: an editable one, or (read-only) the literal variant with
 * `cursor-not-allowed`, `TemporalSegment.tsx:72-92`.
 */
export const segmentClass = (placeholder: boolean, disabled: boolean, readOnly: boolean) =>
  readOnly
    ? cn(
        segmentVariants({ type: 'literal', isPlaceholder: placeholder, disabled }),
        !disabled && 'cursor-not-allowed',
        SEGMENT_LAB_CLASSES,
      )
    : cn(
        segmentVariants({ type: 'editable', isPlaceholder: placeholder, disabled }),
        SEGMENT_LAB_CLASSES,
      );

/** A literal: DS-inserted (`Literal`, faded when disabled) or the locale's (`TemporalSegment` literal variant). */
export const literalClass = (origin: 'ds' | 'locale', disabled: boolean) =>
  origin === 'ds'
    ? literalVariants({ disabled })
    : cn(segmentVariants({ type: 'literal', isPlaceholder: false, disabled }));

// Copied verbatim from DS `TemporalCore/TemporalClear.tsx` (it takes no `data-testid`).
export const clearClass = cn(
  'inline-flex items-center justify-center',
  'icon-md text-icon-primary',
  'transition-[color,opacity] hover:not-disabled:text-icon-secondary starting:opacity-0',
  'border-0 bg-transparent p-0',
  'cursor-pointer',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'rounded-4 outline-none focus-visible:ring-3 focus-visible:ring-focus-primary',
);
