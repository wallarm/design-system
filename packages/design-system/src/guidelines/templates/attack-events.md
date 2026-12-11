---
title: Attack events
description: Use when building a security event log - a filtered, sorted, paged table of detected attacks with bulk triage and a wide event drawer down to the raw request.
components: [Page, PageHeader, PageHeaderGroup, PageTitle, PageDescription, PageActions, PageToolbar, PageContent, FilterInput, Table, TableActionBar, TableEmptyState, Pagination, PaginationPageSize, PaginationPrevious, PaginationList, PaginationNext, Badge, HttpMethod, ResponseCode, Ip, IpCountry, IpAddress, IpProvider, FormatDateTime, Drawer, DrawerContent, DrawerHeader, DrawerBody, DrawerResizeHandle, Heading, Text, Tabs, TabsList, TabsTrigger, Tooltip, Attribute, AttributeLabel, AttributeValue, Chart, LineChart, BarList, PieChart, ScrollArea, InlineCodeSnippet, CodeSnippetRoot, CodeSnippetContent, CodeSnippetLineNumbers, CodeSnippetCode, Separator, DropdownMenu, EmptyState, Tag, Button]
keywords: [attacks, events, event drawer, security events, event log, attack log, detections, threats, traffic log, requests, raw request, payload, block IP, triage, query builder, filter, pagination, bulk actions]
order: 20
---

# Attack events

A log of every attack that was detected. Filter it, sort it, act on many rows at once, and open one attack down to the raw HTTP request.

## What it shows

- The [Resource list page](../patterns/resource-list-page.md) frame with one "Export CSV" action. There is no create button: nobody creates an attack by hand.
- [Filtering](../patterns/filtering.md) with a query builder (`FilterInput`): attack type, severity, status, source IP, host, method, response code and date.
- An [Entity table](../patterns/entity-table.md) with two-line cells, severity and status badges, and ready-made cells for the method, the IP and the response code. Sorting is done by the server (`manualSorting`).
- Actions on many rows at once (`TableActionBar`): mark as false positive, block the source IPs, export.
- Paging under the table (`Pagination`) with a page-size picker.
- A [Complex drawer](../patterns/complex-drawer.md) for one attack. Overview has its attributes and charts. Requests has the list of requests and the one you picked, with the attack payload marked in the full request (`CodeSnippetRoot` `lines`).
- No results, a failed load and the first load follow [Empty states](../patterns/empty-states.md).

## Examples

The whole log: a severity filter applied, sorted by time, ten rows a page; tick rows for the bulk bar. Open a row (or "Open event" in its row menu) to see the complex drawer; on Requests, pick a request to see its payload highlighted in the full request.

```story
Default
```

The query matched nothing: "No results found" and "Reset filters" clears it.

```story
NoResults
```

The list failed to load: "Couldn't load attacks" and "Try again" in place of the rows.

```story
LoadError
```

First load: the real header and filter over skeleton rows.

```story
Loading
```

## Related

- [Resource list page](../patterns/resource-list-page.md)
- [Entity table](../patterns/entity-table.md)
- [Filtering](../patterns/filtering.md)
- [Complex drawer](../patterns/complex-drawer.md)
- [Empty states](../patterns/empty-states.md)
- [Feedback toasts](../patterns/feedback-toasts.md)
