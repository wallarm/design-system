---
title: Rule editor
description: Use when building a create or edit flow for a custom security rule, with scope, a condition written as code, an action and a review step.
components: [Page, PageHeader, PageToolbar, PageContent, Table, SearchInput, Drawer, Stepper, Field, Input, Select, Checkbox, CheckboxGroup, HttpMethod, CodeEditorRoot, CodeEditorContent, CodeSnippetRoot, InlineCodeSnippet, RadioGroup, Radio, Attribute, Badge, Alert, Button, Toaster]
keywords: [rule, custom rule, security rule, policy, wizard, stepper, multi-step, condition, code editor, yaml, scope, host, path, methods, block, monitor, review, create rule]
order: 50
---

# Rule editor

A list of custom rules with a "Create rule" button. The button opens a drawer with four steps: where the rule applies, what it looks for, what it does, and a review before anything is saved.

## What it shows

- A [Resource list page](../patterns/resource-list-page.md) behind the drawer, with the method, a code value and a badge in its cells.
- A four-step drawer (`Stepper`) from [Create and edit forms](../patterns/create-edit-forms.md).
- Scope: a name (`Input`), a host (`Select`) and the methods (`CheckboxGroup`).
- Condition: a `CodeEditor` with YAML highlighting. On review the same code is read-only (`CodeSnippet`).
- Action: block or monitor, picked as cards (`RadioGroup variant='card'`).
- Review: the choices as `Attribute` rows, laid out like a [Detail drawer](../patterns/detail-drawer.md).
- Errors show after the first try to submit. A toast confirms the new rule ([Feedback toasts](../patterns/feedback-toasts.md)).

## Examples

The rules list. Press "Create rule" to open the drawer and walk Scope, Condition, Action and Review; press "Create rule" on Review with gaps to see the drawer jump back to the first invalid step.

```story
Default
```

The rules request still in flight: skeleton rows, with "Create rule" still available.

```story
Loading
```

## Related

- [Create and edit forms](../patterns/create-edit-forms.md)
- [Resource list page](../patterns/resource-list-page.md)
- [Detail drawer](../patterns/detail-drawer.md)
- [Confirmation dialogs](../patterns/confirmation-dialogs.md): guard a dirty drawer on close.
- [Feedback toasts](../patterns/feedback-toasts.md)
