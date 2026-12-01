import {
  type ComponentProps,
  type CSSProperties,
  type FC,
  type Ref,
  useLayoutEffect,
  useRef,
} from 'react';
import { progressRangeVariants, progressTrackVariants } from '../../components/Progress/classes';
import type { ProgressColor, ProgressSize } from '../../components/Progress/types';
import { cn } from '../../utils/cn';
import type { TestableProps } from '../../utils/testId';

// Ark's `en-US` percent formatter (no LocaleProvider in DS): 0 fraction digits, "NaN%" for NaN.
const percentFormat = new Intl.NumberFormat('en-US', { style: 'percent' });

// The theme rule keys on Ark's data-scope/part, which the lab drops: width from the variable,
// and the indeterminate sweep on the global `progress-indeterminate` keyframes (R123).
const rangeWidth =
  'w-(--progress-value) data-[state=indeterminate]:w-1/2 data-[state=indeterminate]:transition-none data-[state=indeterminate]:animate-[progress-indeterminate_1s_ease-in-out_infinite]';

/**
 * `ref`, `className`, `style` and `data-testid` land on the root (the layout box, as in DS: a
 * wrapper-level decision); every other div prop (`id`, `aria-*`, `data-*`, handlers) lands on the
 * progressbar, the element with the role (API_CONVENTIONS §11).
 */
export interface ProgressProps
  extends Omit<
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
  // Zag: no value is midValue, unclamped percent, NaN reads -1, complete only at exactly max.
  const value = valueProp === undefined ? min + (max - min) / 2 : valueProp;
  const state = value === null ? 'indeterminate' : value === max ? 'complete' : 'loading';
  const percent =
    value === null ? null : Number.isNaN(value) ? -1 : ((value - min) / (max - min)) * 100;
  const text = percent === null ? '' : percentFormat.format(percent / 100);
  const rangeRef = useRef<HTMLDivElement>(null);
  // An author name wins; a named bar then reports its value text as aria-valuetext (OB-2 fixed).
  const named = rest['aria-label'] != null || rest['aria-labelledby'] != null;

  useLayoutEffect(() => {
    const rangeStyle = rangeRef.current?.style;
    if (percent === null) rangeStyle?.removeProperty('--progress-value');
    else rangeStyle?.setProperty('--progress-value', `${percent}%`);
  }, [percent]);

  return (
    <div
      ref={ref}
      style={style}
      data-slot='progress'
      data-testid={testId}
      data-state={state}
      data-orientation='horizontal'
      // OB-7 not copied: no data-value="NaN".
      data-value={value === null || Number.isNaN(value) ? undefined : value}
      className={cn('flex items-center gap-8 min-w-118 w-full', className)}
    >
      <div
        {...rest}
        data-slot='progress-track'
        role='progressbar'
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value ?? undefined}
        aria-label={
          rest['aria-label'] ?? (rest['aria-labelledby'] ? undefined : text || 'loading...')
        }
        aria-valuetext={rest['aria-valuetext'] ?? (named && text ? text : undefined)}
        data-state={state}
        data-orientation='horizontal'
        className={progressTrackVariants({ size, color })}
      >
        <div
          ref={rangeRef}
          data-slot='progress-range'
          data-state={state}
          data-orientation='horizontal'
          className={cn(progressRangeVariants({ size, color }), rangeWidth)}
        />
      </div>
      {showValue && (
        <span
          data-slot='progress-value'
          aria-live='polite'
          className='text-text-secondary font-sans-display text-xs font-medium tabular-nums'
        >
          {text}
        </span>
      )}
    </div>
  );
};

Progress.displayName = 'Progress';
