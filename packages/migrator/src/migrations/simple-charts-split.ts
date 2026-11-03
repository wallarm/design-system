import { type ExportDeclaration, type ImportDeclaration, Node, SyntaxKind } from 'ts-morph';

import type { Migration } from '../lib/types';

const SUBPATH = '@wallarm-org/design-system/SimpleCharts';
const HINT =
  'The SimpleCharts subpath was removed: every chart is its own entry (@wallarm-org/design-system/<ChartName>; shared helpers and types live in /Chart)';

/** New subpath (under @wallarm-org/design-system/) for every export of the old SimpleCharts barrel. */
const SUBPATHS: Record<string, string[]> = {
  AreaChart: [
    'AreaChart',
    'AreaChartArea',
    'AreaChartAreaProps',
    'AreaChartBody',
    'AreaChartBodyProps',
    'AreaChartProps',
    'AreaChartVariant',
  ],
  BarChart: [
    'BarChart',
    'BarChartBody',
    'BarChartBodyProps',
    'BarChartEmpty',
    'BarChartEmptyProps',
    'BarChartGrid',
    'BarChartProps',
    'BarChartStack',
    'BarChartTooltip',
    'BarChartTooltipProps',
    'BarChartTooltipRenderArgs',
    'BarChartXAxis',
    'BarChartXAxisProps',
    'BarChartYAxis',
    'BarChartYAxisProps',
  ],
  BarList: [
    'BarList',
    'BarListBar',
    'BarListBarProps',
    'BarListItem',
    'BarListItemProps',
    'BarListLabel',
    'BarListLabelProps',
    'BarListPercent',
    'BarListPercentProps',
    'BarListProps',
    'BarListSkeleton',
    'BarListSkeletonProps',
    'BarListValue',
    'BarListValueProps',
  ],
  Chart: [
    'Chart',
    'ChartActions',
    'ChartActionsProps',
    'ChartColor',
    'ChartEmpty',
    'ChartEmptyProps',
    'ChartHeader',
    'ChartHeaderProps',
    'ChartHourCycle',
    'ChartProps',
    'ChartTimeFormatterOptions',
    'ChartTimeFormatters',
    'ChartTimeOrder',
    'ChartTitle',
    'ChartTitleProps',
    'formatChartDate',
    'formatChartDateTime',
    'formatChartHour',
    'formatChartTimezone',
    'useChartTimeFormatters',
    'withTimezoneChip',
  ],
  ColumnChart: [
    'ColumnChart',
    'ColumnChartBody',
    'ColumnChartBodyProps',
    'ColumnChartProps',
    'ColumnChartStack',
    'ColumnChartXAxis',
    'ColumnChartXAxisProps',
  ],
  Funnel: [
    'Funnel',
    'FunnelColor',
    'FunnelProps',
    'FunnelSkeleton',
    'FunnelSkeletonProps',
    'FunnelStart',
    'FunnelStep',
    'FunnelStepProps',
  ],
  HorizontalBarStack: [
    'HorizontalBarStack',
    'HorizontalBarStackDatum',
    'HorizontalBarStackProps',
    'HorizontalBarStackSkeleton',
    'HorizontalBarStackSkeletonProps',
  ],
  LineChart: [
    'LineChart',
    'LineChartBody',
    'LineChartBodyProps',
    'LineChartDatum',
    'LineChartEmpty',
    'LineChartEmptyProps',
    'LineChartGrid',
    'LineChartGridProps',
    'LineChartHoverPopover',
    'LineChartHoverPopoverDot',
    'LineChartHoverPopoverDotProps',
    'LineChartHoverPopoverProps',
    'LineChartHoverPopoverRow',
    'LineChartHoverPopoverRowProps',
    'LineChartHoverPopoverTimestamp',
    'LineChartHoverPopoverTimestampProps',
    'LineChartLegend',
    'LineChartLegendItem',
    'LineChartLegendItemProps',
    'LineChartLegendOrientation',
    'LineChartLegendProps',
    'LineChartLine',
    'LineChartLineProps',
    'LineChartProps',
    'LineChartRange',
    'LineChartRangeProps',
    'LineChartSeries',
    'LineChartTooltip',
    'LineChartTooltipProps',
    'LineChartTooltipRenderArgs',
    'LineChartXAxis',
    'LineChartXAxisProps',
    'LineChartYAxis',
    'LineChartYAxisProps',
    'LineChartZoomBrush',
    'LineChartZoomBrushProps',
    'LineChartZoomPopover',
    'LineChartZoomPopoverConfirm',
    'LineChartZoomPopoverConfirmProps',
    'LineChartZoomPopoverProps',
    'LineChartZoomPopoverRange',
    'LineChartZoomPopoverRangeProps',
    'LineChartZoomRange',
  ],
  Metric: [
    'Metric',
    'MetricCaption',
    'MetricCaptionProps',
    'MetricDelta',
    'MetricDeltaProps',
    'MetricHeader',
    'MetricHeaderProps',
    'MetricProps',
    'MetricSkeleton',
    'MetricSkeletonProps',
    'MetricSparkline',
    'MetricSparklineColor',
    'MetricSparklineCurve',
    'MetricSparklinePoint',
    'MetricSparklineProps',
    'MetricTotal',
    'MetricTotalConnector',
    'MetricTotalProps',
    'MetricValue',
    'MetricValueProps',
  ],
  PieChart: [
    'LegendDot',
    'LegendDotProps',
    'PieChart',
    'PieChartCenter',
    'PieChartCenterLabel',
    'PieChartCenterLabelPluralRules',
    'PieChartCenterLabelProps',
    'PieChartCenterProps',
    'PieChartCenterValue',
    'PieChartCenterValueProps',
    'PieChartDatum',
    'PieChartDonut',
    'PieChartDonutProps',
    'PieChartLegend',
    'PieChartLegendItem',
    'PieChartLegendItemProps',
    'PieChartLegendPercent',
    'PieChartLegendPercentProps',
    'PieChartLegendPercentVariant',
    'PieChartLegendProps',
    'PieChartLegendValue',
    'PieChartLegendValueProps',
    'PieChartProps',
    'PieChartSkeleton',
    'PieChartSkeletonProps',
  ],
};
const TARGET = new Map(Object.entries(SUBPATHS).flatMap(([to, names]) => names.map(n => [n, to])));

type Decl = ImportDeclaration | ExportDeclaration;

/** Why this declaration can't be split per chart, or undefined when it can. */
function blocker(decl: Decl): string | undefined {
  if (Node.isImportDeclaration(decl)) {
    if (decl.getNamespaceImport()) return 'namespace import, split it into named imports per chart';
    if (decl.getDefaultImport()) return 'default import, the package has no default export';
  } else if (!decl.hasNamedExports()) {
    return 'export * re-export, re-export each chart subpath you need';
  }
  const specs = Node.isImportDeclaration(decl) ? decl.getNamedImports() : decl.getNamedExports();
  if (specs.length === 0) return 'side-effect import, import the charts you need instead';
  const unknown = specs.map(s => s.getName()).filter(n => !TARGET.has(n));
  if (unknown.length > 0) return `unknown export(s) ${unknown.join(', ')}, move them by hand`;
  return undefined;
}

export const migration: Migration = {
  id: 'simple-charts-split',
  title: 'SimpleCharts subpath split → @wallarm-org/design-system/<ChartName>',
  transform(file, ctx) {
    const decls: Decl[] = [...file.getImportDeclarations(), ...file.getExportDeclarations()];
    for (const decl of decls) {
      const from = decl.getModuleSpecifierValue();
      // Deep `/SimpleCharts/<Chart>` imports worked through the `./*` export; each chart kept its exports.
      if (from?.startsWith(`${SUBPATH}/`)) {
        const chart = from.slice(SUBPATH.length + 1);
        if (Object.hasOwn(SUBPATHS, chart)) {
          decl.getModuleSpecifier()?.setLiteralValue(`@wallarm-org/design-system/${chart}`);
        } else {
          ctx.report(decl, `${HINT}: deep import ${chart}, move it by hand`);
        }
        continue;
      }
      if (from !== SUBPATH) continue;
      const reason = blocker(decl);
      if (reason) {
        ctx.report(decl, `${HINT}: ${reason}`);
        continue;
      }
      // One declaration per target, in first-use order; spec text keeps `type` and `as` aliases.
      const groups = new Map<string, string[]>();
      const specs = Node.isImportDeclaration(decl)
        ? decl.getNamedImports()
        : decl.getNamedExports();
      for (const spec of specs) {
        const to = TARGET.get(spec.getName()) as string;
        groups.set(to, [...(groups.get(to) ?? []), spec.getText()]);
      }
      const keyword = Node.isImportDeclaration(decl) ? 'import' : 'export';
      const typeOnly = decl.isTypeOnly() ? ' type' : '';
      const quote = decl.getModuleSpecifier()?.getText()[0] ?? "'";
      const semi = decl.getText().trimEnd().endsWith(';') ? ';' : '';
      const text = [...groups]
        .map(
          ([to, names]) =>
            `${keyword}${typeOnly} { ${names.join(', ')} } from ${quote}@wallarm-org/design-system/${to}${quote}${semi}`,
        )
        .join('\n');
      decl.replaceWithText(text);
    }
    // import('…/SimpleCharts'), require, vi.mock and the like: the specifier can't be split.
    for (const lit of file.getDescendantsOfKind(SyntaxKind.StringLiteral)) {
      const parent = lit.getParent();
      const value = lit.getLiteralValue();
      if (value !== SUBPATH && !value.startsWith(`${SUBPATH}/`)) continue;
      if (Node.isImportDeclaration(parent) || Node.isExportDeclaration(parent)) continue;
      ctx.report(
        lit,
        `${HINT}: dynamic import or module reference, point it at each chart subpath`,
      );
    }
  },
};
