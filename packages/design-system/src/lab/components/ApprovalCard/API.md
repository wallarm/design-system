# Lab ApprovalCard — API sketch

The DS `ApprovalCard` (`components/ApprovalCard`), re-exported. It reaches no Ark: a `role='group'`
div labelled by its caption, a surface holding the app's children while pending, and an
always-mounted `role='status'` region that takes focus when the focused action unmounts on resolve.
Same markup, classes and props, so 1:1 by construction. The buttons and the menu are the app's; the
lab stories compose them from lab Button, SplitButton, DropdownMenu, CodeSnippet and Avatar.

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `ApprovalCard` | `div` (`ref` lands here) | `group` named by the caption | `approval-card` | the consumer's, or `{base}--approval-card` |
| caption | `div` | none | `approval-card-caption` | `{testId}--caption` |
| surface (pending) | `div` | none | `approval-card-surface` | `{testId}--surface` |
| status row (resolved) | `div`, `tabIndex=-1`, inside `role='status'` | none | `approval-card-status` | `{testId}--status` |
| `ApprovalCardContent` | `div` | none | `approval-card-content` | `{testId}--content` |
| `ApprovalCardActions` | `div` | none | `approval-card-actions` | `{testId}--actions` |

## Migration from `components/ApprovalCard`

None: the same API and markup.
