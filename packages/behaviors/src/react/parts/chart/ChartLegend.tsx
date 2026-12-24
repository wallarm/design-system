import type { ComponentProps } from 'react';

import { ChartLegendItem } from './ChartLegendItem';
import { chartParts } from './chartParts';
import { ChartRows } from './ChartRows';

/** @experimental */
export type ChartLegendProps = ComponentProps<typeof chartParts.Legend>;

/**
 * The legend: a group of row toggles, named `Series` unless you name it. With no children it
 * fills itself, a `ChartLegendItem` a row; pass children to lay the items out yourself.
 * @experimental
 */
export function ChartLegend({ children, ...props }: ChartLegendProps) {
  const named = props['aria-label'] !== undefined || props['aria-labelledby'] !== undefined;
  return (
    <chartParts.Legend aria-label={named ? undefined : 'Series'} {...props}>
      {children ?? (
        <ChartRows all>{row => <ChartLegendItem key={row.key} row={row.key} />}</ChartRows>
      )}
    </chartParts.Legend>
  );
}
