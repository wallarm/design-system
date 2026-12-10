---
title: Page states
description: Use when a list page must handle every state it goes through, from loading and first use to no results, load errors, read-only access and partial failure.
components: [Page, PageHeader, PageHeaderGroup, PageTitle, PageDescription, PageActions, PageToolbar, PageContent, Button, SearchInput, SegmentedTabs, SegmentedTabsList, SegmentedTabsTrigger, NumericBadge, Table, TableEmptyState, EmptyState, EmptyStateIllustration, EmptyStateMessage, EmptyStateTitle, EmptyStateDescription, EmptyStateActions, EmptyStateLink, Alert, AlertIcon, AlertContent, AlertTitle, AlertDescription, AlertControls, Tooltip, TooltipTrigger, TooltipContent, Badge, Avatar, Code, Ip, FormatDateTime, DropdownMenu, VStack]
keywords: [page states, loading, skeleton, empty, first use, no results, error, failed to load, try again, read only, no permission, partial failure, degraded, api tokens, list page]
order: 80
---

# Page states

One list page, API tokens, in every state it can be in. The header, the toolbar and the columns stay the same in each example, so the only thing that changes is the state.

## What it shows

- The [Resource list page](../patterns/resource-list-page.md) frame, one example per state.
- An [Entity table](../patterns/entity-table.md) of API tokens with a row menu.
- Loading, first use, no results and a failed load, all from [Empty states](../patterns/empty-states.md). The failed list is the same composition as the Patterns/Error states `Default` story.
- Two states no pattern covers yet. Read-only access: the create button is disabled with a tooltip, rows have no menu, and an info `Alert` says why. Partial failure: a warning `Alert` above the rows that did load.
- A "Copy token ID" toast from [Feedback toasts](../patterns/feedback-toasts.md).

## Examples

Data: search, status tabs and the row menu all work.

```story
Default
```

First load: skeleton rows, tabs without counts.

```story
Loading
```

Nothing yet: the header keeps the create action, so the empty state only links to the docs.

```story
Empty
```

Search matched nothing: "Reset filters" clears the search.

```story
NoResults
```

The list failed to load: `EmptyState` with "Try again" in place of the rows.

```story
LoadError
```

Read-only access: the list stays, every write action goes.

```story
NoPermission
```

Usage data failed for some rows: a warning, an em dash in the affected cells.

```story
PartialFailure
```

## Related

- [Resource list page](../patterns/resource-list-page.md)
- [Empty states](../patterns/empty-states.md)
- [Entity table](../patterns/entity-table.md)
- [Feedback toasts](../patterns/feedback-toasts.md)
