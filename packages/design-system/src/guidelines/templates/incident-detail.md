---
title: Incident detail
description: Use when building a page for one incident or vulnerability, with severity, status, owner and resolve actions in the header and tabs for overview, timeline, events, comments.
components: [Page, PageHeader, PageHeaderGroup, PageTitle, PageActions, PageContent, Tabs, TabsList, TabsTrigger, TabsContent, NumericBadge, Badge, SplitButton, Button, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, Avatar, AvatarFallback, Alert, AlertContent, AlertTitle, AlertDescription, AlertControls, Attribute, AttributeLabel, AttributeValue, InlineCodeSnippet, HttpMethod, Ip, IpCountry, IpAddress, FormatNumber, FormatDateTime, CodeSnippetRoot, CodeSnippetHeader, CodeSnippetContent, CodeSnippetCode, Card, CardHeader, CardTitle, CardContent, Timeline, TimelineItem, TimelineIndicator, TimelineContent, TimelineTitle, TimelineDescription, Table, Code, ResponseCode, Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter, Textarea, Field, Skeleton, Heading, Text, HStack, VStack]
keywords: [incident, incident page, vulnerability, vulnerability detail, attack detail, case, investigation, severity, assignee, owner, resolve, false positive, accept risk, timeline, activity, history, related events, comments, detail page, entity page, record page]
order: 40
---

# Incident detail

One security incident on a full page. The header says what happened, how bad it is, who owns it and what to do next. Four tabs hold the evidence. Change the words and the same screen fits a vulnerability, a finding or any record that goes through stages.

## What it shows

- The page frame from [Resource list page](../patterns/resource-list-page.md), with tabs (`TabsList`) between the header and the content.
- The header: the title, a severity badge, a status badge, then the ID, host and open time in quiet text. The actions are an assignee menu, a Resolve `SplitButton` with the other outcomes in its menu, and a "more" menu.
- Overview: an `Alert` while the attack is still going, the attributes, the description and the request as code. A card beside it shows the latest events.
- Timeline: every event, newest first, with an icon colored by who acted.
- Related events: an [Entity table](../patterns/entity-table.md) with the method, IP, response code and result.
- Comments: one per author with an avatar, and a field to add a new one.
- "Mark as false positive" asks first, with a [Confirmation dialog](../patterns/confirmation-dialogs.md). Resolve can be undone, so it runs at once. Both end with a [Feedback toast](../patterns/feedback-toasts.md).
- While loading, the tabs and actions stay in place and the content shows skeletons.

## Examples

The whole page on the Overview tab. Open the Resolve split button's menu and pick "Mark as false positive" to see the confirmation dialog.

```story
Default
```

The Timeline tab with every entry.

```story
TimelineTab
```

First load with skeletons.

```story
Loading
```

## Related

- [Complex drawer](../patterns/complex-drawer.md): the same incident in a side panel when the list must stay visible.
- [Resource list page](../patterns/resource-list-page.md)
- [Entity table](../patterns/entity-table.md)
- [Confirmation dialogs](../patterns/confirmation-dialogs.md)
- [Feedback toasts](../patterns/feedback-toasts.md)
- [Application layout](../patterns/app-layout.md): the shell and breadcrumbs around this page.
