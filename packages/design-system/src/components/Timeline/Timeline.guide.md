---
examples: [WithContent, WithAgent, WithoutConnector]
---

## About

Timeline is a vertical run of events in the order they happened: a rule proposed, approved, applied. It records what has already taken place. For a task the user is still walking through, step by step, `Stepper` is the component.

Each event is one item with two optional halves: the rail on the left (a marker and the line to the next event) and the content on the right. The last item drops its line and its bottom padding on its own.

| Option | What it gives |
| --- | --- |
| Rail and content | The full form: a marker, a line, a title and a description |
| Rail only | A bare sequence of markers |
| Content only | Titles and descriptions with no drawn line |
| `color` on `TimelineIndicator` | A colored marker for an event that stands out |

## Anatomy

| Element | Description |
| --- | --- |
| `TimelineItem` | Required. One event. |
| `TimelineConnector` | Optional. The rail: holds the indicator and the separator. |
| `TimelineIndicator` | Optional. The marker of the event: a small outlined badge with a number or an icon. |
| `TimelineSeparator` | Optional. The line down to the next event. Hidden on the last item. |
| `TimelineContent` | Optional. The text side of the event. |
| `TimelineTitle` | Optional. What happened, in one line. |
| `TimelineDescription` | Optional. The details: who, when, why. |

## Best practices

- Do: Use for a history of events on one object: an audit trail, the life of a rule, the stages of an incident.
- Do: Keep one order for the whole product: either oldest first or newest first.
- Do: Put the actor in the content with `Avatar` for a person and `AgentItem` for an agent.
- Do: Show the time of each event with `FormatDateTime`.
- Don't: Use for steps the user has to complete. Use `Stepper` instead.
- Don't: Use to show how far a process has gone. Use `Progress` instead.
- Don't: Use for a long log with many fields an event. Use `Table` instead.
- Don't: Use for items with no order in time. Use `List` instead.

## Content

- A title says what happened, in the past tense: "Rule approved", not "Approval".
- The description adds who and when. Keep it to a line or two.
- Number the markers only when the number means something. Otherwise use an icon.

## Accessibility

Timeline is static: an ordered list of events with nothing to operate and no focus of its own.

### Screen readers

- The timeline is an ordered list, so the number of events and the position of each are announced.
- The line between events is a `Separator`, drawn for the eye only.
- Titles and descriptions are plain text, read in order.

### Your part

- Do: Write titles that make sense without the marker: the marker's color and icon are not announced as meaning.
- Do: Put the date and the actor in text, not only in a marker or a color.
- Do: Give an icon-only marker a title next to it that says the same thing.
- Don't: Tell a failed event from a passed one by marker color alone.

## Related

- `Stepper`: steps the user completes, with a current step.
- `Progress`: how far a process has gone.
- `List`: short items with no order in time.
- `FormatDateTime`: the time of an event, as text.
