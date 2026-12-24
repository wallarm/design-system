---
examples: [Checked, Disabled, WithDescription, Multiple, AccessibilityMode]
---

## About

Switch turns one setting on or off, and the change applies at once: notifications, a protection mode, a feature flag. There is no Save step. For a yes or no that waits for the form to be submitted, use `Checkbox`.

It is assembled from the control, a label and an optional description. One switch is one setting; a list of settings is several switches stacked.

| Option | What it gives |
| --- | --- |
| `checked`, `defaultChecked` | On or off |
| `onCheckedChange` | Where the change is applied |
| `a11yMode` | A tick or a cross in the track, so the state does not rest on color |
| `disabled` | A dimmed row that cannot be changed |

## Anatomy

| Element | Description |
| --- | --- |
| `SwitchControl` | Required. The track and the thumb. |
| `SwitchLabel` | Required. The name of the setting. Clicking it flips the switch. |
| `SwitchDescription` | Optional. One line under the label on what the setting does. |

## Best practices

- Do: Use for a single setting that takes effect the moment it is flipped.
- Do: Apply the change in `onCheckedChange`, and confirm a slow or failed save with a `Toast`.
- Do: Stack related switches under a `FieldSet` with a `FieldLegend`.
- Do: Turn on `a11yMode` where the state matters, such as security settings.
- Don't: Use in a form that is saved with a button. Use `Checkbox` instead.
- Don't: Use to pick between two named options, such as "List" and "Grid". Use `SegmentedControl` instead.
- Don't: Use for a toolbar control that is pressed to show or hide something. Use `ToggleButton` instead.

### A switch needs no Save

Flipping it is the action.

```dodont
do: AppliesAtOnce | The setting is on as soon as the switch is. Nothing else to press.
dont: SwitchWithSave | With a Save button the user cannot tell if the switch is already live. That is a checkbox.
```

## Content

- Name the setting with a noun phrase: "Email notifications", "Blocking mode".
- The label stays the same in both states. Never swap it between "On" and "Off".
- Say what turning it on does in `SwitchDescription`.

## Accessibility

Switch is a native checkbox input under the drawn track, so it works from the keyboard with nothing to wire.

The thumb slides between states, and the optional on/off symbols cross-fade. Reduced motion makes these changes immediate.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the switch |
| [[Shift]] [[Tab]] | Moves focus back |
| [[Space]] | Turns it on or off |

### Focus

- Keyboard focus draws a 3px ring around the track.
- A disabled switch is skipped by [[Tab]].

### Screen readers

- `SwitchLabel` is the accessible name.
- The state is announced as checked or not checked.

### Your part

- Do: Always place a `SwitchLabel`. A bare track has no name.
- Do: Use `a11yMode` when on and off must be told apart without color.
- Do: Keep the result of the change visible on the page.
- Do: Say why a switch is disabled, in `SwitchDescription`. A dimmed switch alone reads as broken.
- Don't: Flip the switch back silently when saving fails. Say what happened.

## Related

- `Checkbox`: a yes or no saved with the form.
- `ToggleButton`: a pressed or unpressed button in a toolbar.
- `SegmentedControl`: a choice between two or more named options.
- [Settings page](/patterns/settings-page): how switches are laid out in settings.
