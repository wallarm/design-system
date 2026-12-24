---
examples: [Placement, BeaconTriggered, WaitForInteraction, WaitForInput]
---

## About

Tour is a guided walk through the interface: a welcome card, then a few steps that point at real elements, each with a title, a line of text and Back and Next. It is for a workflow the user would not find alone. For one hint on one control, a `Tooltip` is enough.

A tour is data, not layout. You describe the steps in `useTour({ steps })` and render one `Tour`. It draws each step, the dimmed page, the highlight, the counter and the buttons. Who sees the tour and how often is the product's job.

| Option | What it gives |
| --- | --- |
| `type: 'dialog'` | A centered card with no target, for the welcome and the finish |
| `type: 'tooltip'` | A step anchored to a `target` element, with a highlight around it |
| `backdrop: false` | A step that does not dim or block the page |
| `effect: beaconStepEffect()` | A pulsing mark on the target. The step opens when the user clicks the target |
| `effect` with `waitForStepEvent` | A step that waits until the user clicks or types, then moves on |
| `meta.mediaSrc`, `meta.shape` | A picture or a video above the text; a round highlight for a small target |

## Best practices

- Do: Use to walk a user through one workflow, step by step, the first time they meet it.
- Do: Keep it to three to five steps with one goal. Every step is one the user did not ask for.
- Do: Start it from a button such as "Show me around", or when the feature is first used.
- Do: Record `onFinish`, `onSkip` and `onDismiss`, and do not show the tour again.
- Do: Set `closeOnInteractOutside: false` for a tour the user started, so a stray click does not end it.
- Don't: Use for a single hint on a control. Use `Tooltip` instead.
- Don't: Use for your own controls or a form next to an element. Use `Popover` instead.
- Don't: Use for a release note or a standing notice. Use `Banner` instead.

## Content

- The title is three to five words and says what the user gains: "Find threats faster", not "Threat filter".
- The description is one or two sentences, one idea a step. Do not describe what is already visible.
- Keep the default buttons: Skip and Start, Back and Next, Back and Finish, or Got it for a single step.
- On a step that waits for an action, the description is the instruction: "Select Add rule to continue".

## Accessibility

Tour is fully usable from the keyboard: the arrows move between steps and each step is read out as it appears.

Cards fade and scale into view, with a shorter exit that completes before removal.
The spotlight moves between targets using the indicator duration and panel easing;
initial placement and same-target scroll updates remain immediate. Reduced motion
keeps the card fade, disables scaling and spotlight movement, and stops the pulse.
Beacons track target and ancestor resizing, window resizing and nested scrolling
without polling every frame. Targets moved solely by transforms or layout changes
that resize none of their ancestors are not continuously tracked by a beacon.

### Keyboard

| Key | What it does |
| --- | --- |
| [[→]] | Goes to the next step |
| [[←]] | Goes to the previous step |
| [[Tab]] | Moves between the buttons of the step and its target |
| [[Enter]] or [[Space]] | Presses the button in focus |
| [[Esc]] | Ends the tour |

### Focus

- Each step moves focus to its main button, the last one in the footer.
- Focus stays within the step and its target until the tour ends.
- A step with an effect has no Back or Next, and [[→]] does nothing on it. The close button and [[Esc]] still work.

### Screen readers

- A step is an alert dialog named by its title and described by its text, and it is announced when it changes.
- The counter reads as "2 of 5". The close button is named "close tour".

### Your part

- Do: Give every step a `title`. It is the name of the step.
- Do: Set `meta.mediaAlt` for a picture that carries meaning.
- Do: Make sure a step that waits for an action can be done from the keyboard.
- Don't: Start a tour on every visit. It takes focus away from the page each time.

## Related

- `Tooltip`: one hint on one control.
- `Popover`: your own content next to an element.
- `EmptyState`: a first-use screen, which can start a tour.
- `Overlay`: the dimmed layer the tour draws behind a step.
