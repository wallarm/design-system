import {
  type ClipboardEvent,
  type FC,
  type KeyboardEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { bindOverflowFit } from '@wallarm-org/behaviors';
import { useMergedRef } from '@wallarm-org/behaviors/react';

import { buildFullPathLabel } from '../../../components/ParameterPath/buildFullPathLabel';
import { jointVariants } from '../../../components/ParameterPath/classes';
import { EXPAND_KEYS } from '../../../components/ParameterPath/constants';
import { formatAsFilter } from '../../../components/ParameterPath/formatAsFilter';
import { ParameterPathEllipsis } from '../../../components/ParameterPath/ParameterPathEllipsis';
import { ParameterPathEncoding } from '../../../components/ParameterPath/ParameterPathEncoding';
import { ParameterPathJoint } from '../../../components/ParameterPath/ParameterPathJoint';
import { ParameterPathMethod } from '../../../components/ParameterPath/ParameterPathMethod';
import { ParameterPathRow } from '../../../components/ParameterPath/ParameterPathRow';
import { ParameterPathSegment } from '../../../components/ParameterPath/ParameterPathSegment';
import type { ParameterPathProps } from '../../../components/ParameterPath/types';
import { useControlled } from '../../../hooks';
import { ChevronRight } from '../../../icons';
import { cn } from '../../../utils/cn';
import { hasTextSelection } from '../../../utils/hasTextSelection';
import { TestIdProvider } from '../../../utils/testId';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export type { CopyFormatData, ParameterPathProps } from '../../../components/ParameterPath/types';

// ResizeObserver sizes are device-pixel snapped: without a tolerance a sub-pixel mismatch flips
// the fold every frame (AS-1205).
const TOLERANCE = 1;
const FIT = 'flex shrink-0';

/**
 * A request parameter's path (method › segments › encoding) that folds its middle segments into
 * "…" when it doesn't fit, on the behaviors `bindOverflowFit` (`from: 'middle'`) and the lab
 * Tooltip. The DS's API.
 */
export const ParameterPath: FC<ParameterPathProps> = ({
  ref,
  method,
  segments,
  encoding,
  attack = false,
  expandable = false,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  copyFormat = formatAsFilter,
  className,
  'data-testid': testId,
  ...rest
}) => {
  const [expandedState, setExpandedUncontrolled] = useControlled({
    controlled: expanded,
    default: defaultExpanded,
  });
  const setExpanded = (next: boolean) => {
    setExpandedUncontrolled(next);
    onExpandedChange?.(next);
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRef(ref, containerRef);
  const [isTruncated, setTruncated] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: these change the measuring row's elements, so it binds again
  useLayoutEffect(() => {
    const container = containerRef.current;
    const layer = measureRef.current;
    if (!container || !layer) return;
    const fit = (kind: string) => [...layer.querySelectorAll(`[data-fit="${kind}"]`)];
    return bindOverflowFit(container, {
      items: () => fit('item'),
      keep: () => fit('keep'),
      overflow: () => fit('overflow')[0],
      from: 'middle',
      tolerance: TOLERANCE,
      report: visible => setTruncated(visible !== null),
    });
  }, [segments.length, method, encoding]);

  // As DS: folded, the row is always first … last.
  const collapsible = isTruncated && segments.length > 2;
  const isExpanded = Boolean(expandedState) && collapsible;
  const interactive = expandable && collapsible;
  const indices = collapsible && !isExpanded ? [0, segments.length - 1] : null;

  const handleCopy = (event: ClipboardEvent<HTMLDivElement>) => {
    const text = copyFormat({ method, segments, encoding });
    if (!text) return;
    event.preventDefault();
    event.clipboardData.setData('text/plain', text);
  };
  // A click that ends a text selection copies, not toggles.
  const handleClick = () => {
    if (!hasTextSelection()) setExpanded(!isExpanded);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (EXPAND_KEYS.includes(event.key)) {
      event.preventDefault();
      setExpanded(!isExpanded);
    }
  };

  return (
    <Tooltip disabled={!isTruncated || isExpanded}>
      <TooltipTrigger asChild>
        <div
          {...rest}
          data-testid={testId}
          data-slot='parameter-path'
          data-truncated={isTruncated || undefined}
          data-expanded={isExpanded || undefined}
          ref={rootRef}
          onCopy={handleCopy}
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-expanded={interactive ? isExpanded : undefined}
          onClick={interactive ? handleClick : undefined}
          onKeyDown={interactive ? handleKeyDown : undefined}
          className={cn(
            // `w-full`: the observed width is the space given, never the row's own (AS-1205).
            'relative flex w-full min-w-0 items-center',
            interactive && 'cursor-pointer',
            className,
          )}
        >
          <TestIdProvider value={testId}>
            <ParameterPathRow
              forMeasurement={false}
              isExpanded={isExpanded}
              indices={indices}
              method={method}
              segments={segments}
              encoding={encoding}
              attack={attack}
            />
          </TestIdProvider>
          {/* Every part, each segment with the chevron before it, for the widths. */}
          <div
            ref={measureRef}
            data-slot='parameter-path-row'
            data-row='measure'
            aria-hidden='true'
            className='pointer-events-none invisible absolute top-0 left-[-9999px] flex items-center gap-0'
          >
            <TestIdProvider value={undefined}>
              {method && (
                <span data-fit='keep' className={FIT}>
                  <ParameterPathMethod method={method} />
                </span>
              )}
              {segments.map((segment, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a path's segments are positional
                <span key={index} data-fit='item' className={FIT}>
                  {(index > 0 || method) && <ParameterPathJoint />}
                  <ParameterPathSegment
                    index={index}
                    variant={index === segments.length - 1 ? 'highlighted' : 'default'}
                    withZap={index === segments.length - 1 && attack}
                  >
                    {segment}
                  </ParameterPathSegment>
                </span>
              ))}
              {encoding && (
                <span data-fit='keep' className={FIT}>
                  <ParameterPathJoint />
                  <ParameterPathEncoding>{encoding}</ParameterPathEncoding>
                </span>
              )}
              <span data-fit='overflow' className={FIT}>
                {/* The chevron the "…" brings: DS's look, no slot of its own (it never shows). */}
                <span className={jointVariants()}>
                  <ChevronRight size='sm' />
                </span>
                <ParameterPathEllipsis />
              </span>
            </TestIdProvider>
          </div>
        </div>
      </TooltipTrigger>
      <TooltipContent>{buildFullPathLabel(method, segments, encoding)}</TooltipContent>
    </Tooltip>
  );
};

ParameterPath.displayName = 'ParameterPath';
