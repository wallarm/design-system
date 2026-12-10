---
examples: [WithField, WithRequirements, WithError, Sizes, Disabled]
---

## About

PasswordInput is a field for a secret the user types: a password, a passphrase. The text is masked, and an eye button on the right shows it and hides it again.

It is `Input` with that one button added, so it takes the same props and behaves the same inside a `Field`. The only prop it does not take is `type`: the eye button owns it.

| Option | Values |
| --- | --- |
| Size | `default`, `medium`, `small` |
| States | masked, shown, focus, error, disabled |
| Content | the typed secret, a placeholder, the eye button |

## Best practices

- Do: Use for every secret the user types by hand: sign in, sign up, change password.
- Do: Keep it masked at the start. The user decides when to look.
- Do: Show the rules next to the field from the first moment, with `PasswordComplexity`. Rules that appear only after a failed submit cost a second try.
- Do: Put it in a `Field` with a visible label.
- Don't: Use for a one-time code from an email or an app. Use `InputOTP` instead.
- Don't: Use a plain `Input` with `type='password'`. The user cannot check what they typed.
- Don't: Use to show a secret the system made, like an API token. That is text to copy, not to type: use `Copyable` instead.

### Let the user check what they typed

A masked field with no way to look makes every typo a failed sign in.

```dodont
do: WithReveal | The eye button shows the password on demand.
dont: PlainMasked | A plain masked input gives no way to check the text.
```

## Content

- The label says which password: "Password", "New password", "Confirm password".
- The error is specific where it is safe to be: "Passwords do not match". On sign in, do not say which of the two fields was wrong.
- Write each rule as a state to reach: "At least 8 characters".

## Accessibility

PasswordInput is a native input, so typing, selection and password managers work as usual.

### Focus

- The field is one tab stop with the same 3px ring as `Input`.
- The eye button is skipped by [[Tab]], so the next stop after the password is the next field or Submit. It is reached with the pointer.
- When the field is disabled, the eye button is disabled with it.

### Screen readers

- Inside a `Field` the `FieldLabel` is the accessible name, and the field picks up the invalid and disabled states from the `Field`.
- The eye button is named "Show password" or "Hide password", and a tooltip shows the same words.

### Your part

- Do: Give the field a visible label. A placeholder disappears on the first character.
- Do: Pass `autoComplete`: `current-password` on sign in, `new-password` on sign up and change. Password managers rely on it.
- Do: Pair `error` with a `FieldError` in words.
- Don't: Block paste. It breaks password managers and makes people pick weaker passwords.

## Related

- `PasswordComplexity`: the checklist of rules under a new password.
- `InputOTP`: for a one-time code.
- `Input`: for text that is not a secret.
- [Auth page](/patterns/auth-page): where the password field sits in sign in and sign up.
