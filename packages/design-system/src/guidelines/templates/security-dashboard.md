---
title: Security dashboard
description: Use when building the overview screen of a security product, with KPI tiles, traffic and attack charts, breakdowns and a top threats table under one period selector.
components: [Page, PageHeader, PageHeaderGroup, PageTitle, PageDescription, PageActions, PageToolbar, PageContent, SegmentedControl, SegmentedControlItem, Button, Chart, ChartHeader, ChartTitle, ChartActions, Metric, MetricHeader, MetricValue, MetricTotal, MetricDelta, MetricCaption, MetricSparkline, MetricSkeleton, LineChart, LineChartBody, LineChartGrid, LineChartXAxis, LineChartYAxis, LineChartLine, LineChartTooltip, LineChartLegend, LineChartLegendItem, LineChartHoverPopoverDot, LineChartEmpty, PieChart, PieChartDonut, PieChartCenter, PieChartCenterValue, PieChartCenterLabel, PieChartLegend, PieChartLegendItem, PieChartLegendValue, PieChartLegendPercent, PieChartSkeleton, LegendDot, BarList, BarListItem, BarListBar, BarListLabel, BarListValue, BarListPercent, BarListSkeleton, HorizontalBarStack, HorizontalBarStackSkeleton, Skeleton, Table, TableEmptyState, Badge, HttpMethod, Ip, IpCountry, IpAddress, FormatDateTime, DropdownMenu, EmptyState, Alert, Heading, Text, HStack, VStack]
keywords: [dashboard, overview, home, security overview, WAAP, API security, KPI, stat tiles, metrics, charts, traffic, incidents, top threats, period selector, time range, analytics]
order: 10
---

# Security dashboard

The first screen of a security product: how much traffic came in, what was attacked, what was blocked and what needs a look now. One period switch at the top drives a grid of chart cards, and a table of top threats closes the page.

## What it shows

- The page frame from [Resource list page](../patterns/resource-list-page.md): one action in the header, the period switch (`SegmentedControl`) alone in the toolbar, the cards in the content.
- Key numbers: a `Chart` card with a `Metric` (the value, a total, the change) and a small trend line (`MetricSparkline`).
- Over time: two `LineChart`s that share a cursor (`syncId`), so hovering one moves both. Requests and attacks never share an axis.
- Breakdowns: a donut with the total in the center (`PieChart`), the most attacked endpoints as bars (`BarList`), and incidents by severity (`HorizontalBarStack`).
- Top threats: one [Entity table](../patterns/entity-table.md) with a status badge, the method, the IP with a flag and the time.
- One period for the whole page: switch it and every card recalculates.
- States from [Empty states](../patterns/empty-states.md). Loading shows chart and table skeletons. An account with no traffic gets one `Alert` with the only action, and a short empty state in each card and in the table.

## Examples

The whole dashboard; the period selector updates every card.

```story
Default
```

First load: each card swaps its body for its own skeleton under a real header.

```story
Loading
```

A tenant with no traffic yet: one alert with the setup action, every card says why it is empty.

```story
NoData
```

## Related

- [Resource list page](../patterns/resource-list-page.md)
- [Entity table](../patterns/entity-table.md)
- [Empty states](../patterns/empty-states.md)
- [Application layout](../patterns/app-layout.md)
