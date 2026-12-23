---
examples: [Nested, WithAgent, SimpleRows, SimpleResult, Working, ErrorStep, WorkedSummary, RichTextContent, TypeIcons]
---

## About

ChainOfThought is a read-only log of what Wally did while answering: searches, tool calls, its own reasoning. It sits above the answer in an `AssistantMessage`, so the user can see how the answer was reached without the steps crowding it.

Each step is one quiet line: an icon for the kind of step, a label and an optional value on the right. A thin line joins a step to the next. A step with content inside opens and closes on click, and that content can be another chain, so a run nests as deep as the agent went.

| Option | What it gives |
| --- | --- |
| `label` | The text of the step: "Searched for blocked requests" |
| `icon` | The kind of step. A dashed circle by default; `null` gives a plain row with no icon and no line |
| `metric` | A value on the right in mono, such as a count or a duration |
| `status` | `done` (default), `running` with a shimmering label, `error` in the danger color |
| children | Details under the step. Their presence makes the row a toggle |
| `open`, `defaultOpen`, `onOpenChange` | Control of the open state. Closed by default |

## Anatomy

| Element | Description |
| --- | --- |
| `ChainOfThought` | Required. The list. Its direct children are steps and nothing else. |
| `ChainOfThoughtStep` | Required. One line of the log, with optional details inside. |

## Best practices

- Do: Use to show the steps behind an answer, in the order they happened.
- Do: Pick one icon per kind of step and keep it across the app. The Type icons example is the recommended set.
- Do: Mark the step in progress with `status='running'`, and switch it to `done` when it ends.
- Do: Fold a long run under one summary step, such as "Worked for 3m 45s".
- Do: Leave steps closed unless the user opens them. The answer is what they came for; the steps are there to check it.
- Don't: Use for steps the user takes themselves. Use `Stepper` instead.
- Don't: Use for a history of events with dates. Use `Timeline` instead.
- Don't: Use for general show and hide sections. Use `Accordion` instead.
- Don't: Wrap a step in another element. The last step then keeps its connecting line.

## Content

- A finished step is in the past tense: "Searched for blocked requests", "Queried attack events".
- A running step is in the present, with an ellipsis: "Querying attack events...".
- Name what the step acted on: the query, the tool, the endpoint.
- Keep a label short. The detail goes inside the step.

### Word a failed step as a failure

The red color is not enough, so the label itself says the step failed.

```dodont
do: FailureInWords | The label says it failed, so the color only supports it.
dont: FailureByColor | Only the red tells this step failed. In grayscale it reads as done.
```

## Accessibility

ChainOfThought is an ordered list. A step with details is a button that opens and closes them; a step without details is plain text unless it has an `onClick` action. A leaf action uses a separate button over the row, keeping label links outside the button and reachable by Tab.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the next step with details or an action, including links in leaf labels |
| [[Shift]] [[Tab]] | Moves back |
| [[Enter]] | Opens or closes the focused step, or activates its leaf action |
| [[Space]] | Opens or closes the focused step, or activates its leaf action |

### Focus

- Steps with details or a leaf action take focus. Keyboard focus draws a 3px ring around the row.
- A closed step's icon turns into a chevron under the pointer or on keyboard focus, to show it opens.
- The content of a closed step is inert: [[Tab]] skips everything inside it.

### Screen readers

- The chain is announced as a list, and each step as a list item.
- A step with details is a button that reports expanded or collapsed.
- A leaf action is a button named by its label; it has no expanded state.
- If you supply `onKeyDown` on a leaf action, that handler owns Enter/Space activation. This preserves existing keyboard handlers without also firing a native click.
- A failed step is read with "Error:" before its label. The connecting lines are hidden.

### Your part

- Do: Word a failed label as a failure: "get_attacks failed".
- Do: Set `aria-busy` on the surrounding `AssistantMessage` while steps are still arriving.
- Don't: Put the only copy of important information inside a closed step.

## Related

- `AssistantMessage`: the answer the chain sits above.
- `Stepper`: steps the user goes through.
- `Timeline`: events in time order.
- `Accordion`: sections that open and close.
