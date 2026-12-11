---
title: Integrations settings
description: Use when building the settings page that connects Wallarm to Slack, Jira, PagerDuty, a SIEM or a webhook, with per-integration notification rules.
components: [AppShell, AppShellHeader, AppShellRail, AppShellRemote, TopHeader, TopHeaderLogo, TopHeaderActions, TopHeaderSeparator, ChatTrigger, NotificationCenter, NotificationCenterTrigger, Logo, NavRail, NavRailBody, NavRailItem, NavRailSeparator, NavRailFooter, RemoteShell, RemoteShellPanel, RemoteShellBreadcrumb, RemoteShellContent, Page, PageHeader, PageHeaderGroup, PageTitle, PageDescription, PageToolbar, PageContent, SearchInput, SegmentedTabs, SegmentedTabsList, SegmentedTabsTrigger, NumericBadge, Table, TableEmptyState, EmptyState, EmptyStateIllustration, EmptyStateMessage, EmptyStateTitle, EmptyStateDescription, EmptyStateActions, Badge, Tag, OverflowList, FormatDateTime, Switch, SwitchControl, SwitchLabel, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuItemIcon, DropdownMenuItemText, DropdownMenuSeparator, Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerBody, DrawerFooter, DrawerClose, Timeline, TimelineItem, TimelineConnector, TimelineIndicator, TimelineSeparator, TimelineContent, TimelineTitle, Field, FieldLabel, FieldIndicator, Input, Select, SelectInput, SelectPositioner, SelectContent, SelectOption, SelectOptionText, SelectOptionIndicator, CheckboxGroup, Checkbox, CheckboxIndicator, CheckboxLabel, CheckboxDescription, Alert, AlertIcon, AlertContent, AlertTitle, AlertDescription, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, Button, HStack, VStack, Text, Toast]
keywords: [integrations, integration settings, connectors, notifications, notification rules, slack, jira, pagerduty, splunk, siem, webhook, teams, telegram, connect, disconnect, send test, test notification, settings section]
order: 70
---

# Integrations settings

The Integrations page of Settings: every tool Wallarm sends events to, in one table. A row shows the status, the events and the last delivery. A switch pauses an integration. The row menu edits, connects, tests or disconnects it.

## What it shows

- The Settings section from [Application layout](../patterns/app-layout.md): its own navigation (`RemoteShell`) and breadcrumbs.
- The [Resource list page](../patterns/resource-list-page.md) frame with search and status tabs.
- [Entity table](../patterns/entity-table.md) cells: an icon with two lines of text, a status badge (Connected, Needs attention, Failed, Not connected), event tags that fold when they do not fit (`OverflowList`), exact times and an on/off `Switch`.
- The edit drawer from [Create and edit forms](../patterns/create-edit-forms.md): two short fields side by side, event checkboxes as cards, and the test result as an `Alert`.
- A save that failed on the server: a red `Alert` at the top of the drawer, and the drawer stays open.
- The disconnect dialog from [Confirmation dialogs](../patterns/confirmation-dialogs.md).
- Toasts from [Feedback toasts](../patterns/feedback-toasts.md): "Send test" starts as loading and ends as success or an error. Save, connect, disconnect and the switch each report their result.
- No results and the first load follow [Empty states](../patterns/empty-states.md).

## Examples

The working page: filter, toggle, connect Telegram, send a test (Splunk fails) or disconnect. Open a row's menu and pick Edit to see the edit drawer with the row marked active; saving Jira fails, so its reason sits atop the form and the drawer stays open. Disconnect in the same menu opens the confirmation dialog.

```story
Default
```

First load: skeleton rows under the real header, tabs without counts.

```story
Loading
```

## Related

- [Application layout](../patterns/app-layout.md)
- [Resource list page](../patterns/resource-list-page.md)
- [Entity table](../patterns/entity-table.md)
- [Create and edit forms](../patterns/create-edit-forms.md)
- [Confirmation dialogs](../patterns/confirmation-dialogs.md)
- [Feedback toasts](../patterns/feedback-toasts.md)
- [Empty states](../patterns/empty-states.md)
- [Settings page](../patterns/settings-page.md): independent values that save on their own.
