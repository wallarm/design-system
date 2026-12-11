---
title: API inventory
description: Use when building an API discovery screen with a host and endpoint tree beside an inspector showing risk, sensitive data, traffic and parameters.
components: [Page, PageHeader, PageHeaderGroup, PageTitle, PageDescription, PageActions, PageToolbar, PageContent, Button, SearchInput, SegmentedTabs, SegmentedTabsList, SegmentedTabsTrigger, NumericBadge, ResizablePanelGroup, ResizablePanel, ResizableHandle, ScrollArea, ScrollAreaViewport, ScrollAreaContent, ScrollAreaScrollbar, TreeView, TreeViewItem, HttpMethod, ParameterPath, ResponseCode, Badge, Tag, Attribute, AttributeLabel, AttributeValue, Heading, Text, HStack, VStack, Separator, Tabs, TabsList, TabsTrigger, TabsContent, Table, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuItemText, DropdownMenuSeparator, Tooltip, TooltipTrigger, TooltipContent, FormatNumber, FormatDateTime, Skeleton, EmptyState, EmptyStateIllustration, EmptyStateMessage, EmptyStateTitle, EmptyStateDescription, EmptyStateActions]
keywords: [api inventory, api discovery, endpoints, hosts, tree, split view, master detail, inspector, resizable, risk score, sensitive data, pii, parameters, http method, parameter path, status codes, attack surface]
order: 30
---

# API inventory

Every host and endpoint found in traffic, as a tree on the left. Pick an endpoint and its details open on the right. The details sit in a panel, not a drawer, because people go through many endpoints in a row.

## What it shows

- The [Resource list page](../patterns/resource-list-page.md) frame, with a two-panel split where the table would be.
- The split can be resized (`ResizablePanelGroup`), and each panel scrolls on its own (`ScrollArea`).
- The tree (`TreeView`): a host is a branch with a count, an endpoint is a row with its method, path and risk score.
- The details panel is laid out like a [Detail drawer](../patterns/detail-drawer.md). With nothing picked it shows one quiet line, as in the [Complex drawer](../patterns/complex-drawer.md).
- Ready-made parts for the data: `ParameterPath`, `ResponseCode`, `HttpMethod`, `Badge` for risk and sensitive data, `FormatNumber` and `FormatDateTime`.
- No results and a failed load follow [Empty states](../patterns/empty-states.md).

## Examples

An endpoint open in the inspector; search, tabs and host rows all work.

```story
Default
```

Nothing selected yet: the inspector names the choice that fills it.

```story
NothingSelected
```

The inventory failed to load: the error and "Try again" take the tree's place.

```story
LoadError
```

First load: skeletons where the tree, attributes and parameters will be.

```story
Loading
```

## Related

- [Resource list page](../patterns/resource-list-page.md)
- [Detail drawer](../patterns/detail-drawer.md)
- [Complex drawer](../patterns/complex-drawer.md)
- [Entity table](../patterns/entity-table.md)
- [Empty states](../patterns/empty-states.md)
- [Filtering](../patterns/filtering.md)
