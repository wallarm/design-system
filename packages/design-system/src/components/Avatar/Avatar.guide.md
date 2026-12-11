---
examples: [Sizes, WithName, WithDescription, Agent, Fallback, ClickToUpload, WithActions, Uploading]
---

## About

Avatar shows a person: their photo on a rounded plate, or their initials or an icon when there is no photo. Use it wherever a person is named, such as an owner, an author, an assignee or the signed-in user. An AI agent is not a person and has no plate: it takes `AgentItem` in the same place.

The plate comes alone or as a user item, with the name beside it. The fallback covers three moments: the photo is loading, it failed, or there is none.

| Option | Values |
| --- | --- |
| Size | `sm` 20px, `md` 24px, `lg` 32px (default), `xl` 56px |
| Content | A photo, initials from the name, or an icon |
| User item | The plate with a name, and a description under it |
| Interactive | `as='button'` makes the plate a button, for changing the photo |
| Agent | `AgentItem` in place of `Avatar`, with the same name and description parts |

## Anatomy

| Element | Description |
| --- | --- |
| `AvatarImage` | Optional. The photo. Keep it mounted and pass no `src` when there is no photo. |
| `AvatarFallback` | Required. The plate with initials from `name`, or an icon. |
| `AvatarContent` | Optional. The text beside the plate. |
| `AvatarName` | Optional. The name, on one line, cut with an ellipsis and a tooltip. |
| `AvatarDescription` | Optional. A second line under the name, such as an email. |
| `AvatarOverlay` | Optional. The "change photo" icon shown over a button avatar on hover and focus. |

## Best practices

- Do: Use for a person, and always include `AvatarFallback`, so a missing photo never leaves a hole.
- Do: Pass `name` to the fallback. Initials tell people apart; the icon does not.
- Do: Use the user item, `AvatarContent` with `AvatarName`, when the name is shown next to the plate. It sets the gap and cuts a long name.
- Do: Match the size to the row: `sm` and `md` in tables and navigation, `lg` in forms, `xl` in a profile card.
- Do: Let people change the photo by making the avatar the trigger of a `FileUpload`, with `as='button'` and an `AvatarOverlay`.
- Don't: Use for an AI agent. Use `AgentItem` instead, or `AgentAvatar` for the character alone.
- Don't: Use for a company, a product or an integration. Use an icon instead.

### Give the fallback a name

Without a photo, initials are the only thing that tells two people apart.

```dodont
do: InitialsFallback | Each plate carries the person's initials.
dont: AnonymousFallback | Three identical icons say only that someone is there.
```

## Content

- Write the name as the person writes it: "Ada Lovelace". Initials come from the first and the last word; at `sm` from the first word only.
- The description is one fact: an email or a role.

## Accessibility

Avatar is a picture next to a name by default, so it stays silent and the name is read. As a button it behaves like any `Button`.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to an avatar rendered as a button |
| [[Enter]] | Activates it, for example opens the file picker |
| [[Space]] | Activates it |

### Focus

- Only an avatar with `as='button'` takes focus. Keyboard focus draws a 3px ring and shows the overlay.
- A disabled button avatar is skipped by [[Tab]] and shows no overlay on hover.

### Screen readers

- The photo has an empty `alt` by default and the initials are hidden, so a user item is read as the name alone.
- A plate on its own with an `aria-label` is announced as an image with that label.
- The overlay is hidden from screen readers. A button avatar is named by its `aria-label`.

### Your part

- Do: Give a plate with no visible name an `aria-label` with the person's name.
- Do: Give a button avatar an `aria-label` that names the action: "Change avatar".
- Don't: Repeat the name in the `alt` of the photo when the name is visible next to it.

## Related

- `AgentAvatar`: the character of an AI agent.
- `FileUpload`: the picker behind a changeable avatar.
- `HoverCard`: a person's card, with the `xl` plate.
