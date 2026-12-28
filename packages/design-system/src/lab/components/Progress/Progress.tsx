import type { ComponentProps, CSSProperties, FC, Ref } from 'react';

import { formatGaugeValue, progress } from '@wallarm-org/behaviors';
import { usePart, usePrimitive, useSlotState } from '@wallarm-org/behaviors/react';

import { progressRangeVariants, progressTrackVariants } from '../../../components/Progress/classes';
import type { ProgressColor, ProgressSize } from '../../../components/Progress/types';
import { cn } from '../../../utils/cn';
import type { TestableProps } from '../../../utils/testId';

// The theme rule keys on Ark's data-scope/part, which the lab drops: the indeterminate sweep on the
// global `progress-indeterminate` keyframes (R123). A determinate width comes inline from the
// primitive's indicator; `--progress-value` (the track's, inherited) is the fallback.
const rangeWidth =
  'w-(--progress-value) data-[state=indeterminate]:w-1/2 data-[state=indeterminate]:transition-none data-[state=indeterminate]:animate-[progress-indeterminate_1s_ease-in-out_infinite]';

// The DS `data-state` vocabulary (Zag's) for the primitive's status.
const DS_STATE = { indeterminate: 'indeterminate', progressing: 'loading', complete: 'complete' };

/**
 * `ref`, `className`, `style` and `data-testid` land on the root (the layout box, as in DS: a
 * wrapper-level decision); every other div prop (`id`, `aria-*`, `data-*`, handlers) lands on the
 * progressbar, the element with the role (API_CONVENTIONS §11).
 */
export interface ProgressProps
  extends
    Omit<
      ComponentProps<'div'>,
      'children' | 'role' | 'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow'
    >,
    TestableProps {
  /** Progress value (0–max). Pass `null` for indeterminate state. */
  value: number | null;
  min?: number;
  max?: number;
  size?: ProgressSize;
  color?: ProgressColor;
  /** Render the value text ("70%") next to the bar. */
  showValue?: boolean;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A progress bar on the behaviors `progress` primitive: its root slot is the track
 * (`role=progressbar`, `aria-value*` clamped to the bounds), its indicator the range, its value
 * part the text span, all under one `usePrimitive` handle so the text sits outside the bar, as in
 * DS. The twin opts out of two UI SDK defaults to keep the DS markup: `valueText` is on only when
 * the author names the bar (DS names it with the value text, "70%" or "loading..."), and the value
 * span is `live` (DS's `aria-live="polite"`) rather than hidden. `locale: 'en-US'` keeps DS's text.
 */
export const Progress: FC<ProgressProps> = ({
  value: valueProp,
  min = 0,
  max = 100,
  size = 'xs',
  color = 'brand',
  showValue = false,
  className,
  style,
  'data-testid': testId,
  ref,
  ...rest
}) => {
  // Zag: no value is the midpoint (OB-5).
  const value = valueProp === undefined ? min + (max - min) / 2 : valueProp;
  const authorText = rest['aria-valuetext'];
  // An author name wins; a named bar then reports its value text as aria-valuetext (OB-2 fixed).
  const named = rest['aria-label'] != null || rest['aria-labelledby'] != null;
  const options = {
    value,
    min,
    max,
    locale: 'en-US',
    valueText: named || authorText != null,
    getValueLabel: authorText == null ? undefined : () => String(authorText),
  };
  const handle = usePrimitive(progress, options);
  const text = useSlotState(handle, state => formatGaugeValue(state.value, state), options);
  const status = useSlotState(
    handle,
    state =>
      state.value === null
        ? 'indeterminate'
        : state.value >= state.max
          ? 'complete'
          : 'progressing',
    options,
  );
  const dataState = DS_STATE[status];
  const shared = { 'data-state': dataState, 'data-orientation': 'horizontal' };

  const range = usePart(
    handle,
    'indicator',
    {},
    { ...shared, className: cn(progressRangeVariants({ size, color }), rangeWidth) },
    'div',
    'progress-range',
    options,
  );
  const track = usePart(
    handle,
    'root',
    {},
    {
      ...rest,
      ...shared,
      'aria-label':
        rest['aria-label'] ?? (rest['aria-labelledby'] ? undefined : text || 'loading...'),
      className: progressTrackVariants({ size, color }),
      children: range,
    },
    'div',
    'progress-track',
    options,
  );
  const label = usePart(
    handle,
    'value',
    { live: true },
    {
      className: 'text-text-secondary font-sans-display text-xs font-medium tabular-nums',
      children: text,
    },
    'span',
    'progress-value',
    options,
  );

  return (
    <div
      ref={ref}
      style={style}
      data-slot='progress'
      data-testid={testId}
      {...shared}
      // OB-7 not copied: no data-value="NaN".
      data-value={value === null || Number.isNaN(value) ? undefined : value}
      className={cn('flex w-full min-w-118 items-center gap-8', className)}
    >
      {track}
      {showValue && label}
    </div>
  );
};

Progress.displayName = 'Progress';
