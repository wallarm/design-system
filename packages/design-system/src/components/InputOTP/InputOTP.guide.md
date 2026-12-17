---
examples: [WithField, Numeric, Masked, WithError, Disabled, Display]
---

## About

InputOTP is a row of single-character cells for a short one-time code: the six digits from an email, an SMS or an authenticator app. Typing moves on to the next cell, and a pasted code fills them all. In code it is imported as `OTPInput`.

The cells form one value. They are grouped with a separator so the user can check the code against the one they received.

| Option | What it gives |
| --- | --- |
| `count` | How many cells. Six by default |
| `groupSize` | Cells per group: 2 by default, 3 for two halves, 0 for no separator |
| `type` | `numeric` by default, `alphanumeric` or `alphabetic` for codes with letters |
| `otp` | Lets the phone or the password manager offer the code it has just received |
| `mask` | Hides the characters as they are typed |
| `size` | `default` for a form, `display` for a screen where the code is the only task |
| `onValueComplete` | A call when the last cell is filled: the moment to verify |

## Best practices

- Do: Use for a code the user has just received and types once.
- Do: Set `count` to the real length of the code and group it the way the message shows it.
- Do: Set `otp` for a code sent to the user, so it can be filled in one tap.
- Do: Verify on `onValueComplete`. A separate Submit click after six digits is a wasted step.
- Do: Give a way out next to the field: "Resend code".
- Do: Keep `size="display"` for a step that is only the code, like email verification in sign-up. In a form it outweighs the fields around it.
- Don't: Use for a password. Use `PasswordInput` instead.
- Don't: Use for a number the user keeps, like a card, a phone or an account number. Use `Input` instead.
- Don't: Use for an amount or a count. Use `NumberInput` instead.
- Don't: Mask a code the user reads off another screen. Masking is for codes worth hiding.

### A code gets cells

The cells show how long the code is and how much of it is typed.

```dodont
do: CodeInCells | Six cells in pairs. The length is clear before the first digit.
dont: CodeInInput | A plain input does not say how long the code is, and a slip is hard to spot.
```

## Content

- The label says what the code is: "Verification code".
- The description says where it was sent: "We sent a 6-digit code to your email".
- The error says what to do next: "That code did not match. Check it or request a new one".

## Accessibility

InputOTP is fully usable from the keyboard and behaves as one field made of cells.

### Keyboard

| Key | What it does |
| --- | --- |
| A character | Fills the cell and moves to the next one |
| [[←]] [[→]] | Move between cells |
| [[Home]] [[End]] | Go to the first or the last cell |
| [[Backspace]] | Clears the cell and moves back one |
| [[Delete]] | Clears the cell |
| [[Enter]] | Submits the form around it when every cell is filled and the field has a `name` |

### Focus

- The row is one tab stop: [[Tab]] lands on the first empty cell and the next [[Tab]] leaves the row.
- The cell in focus has the same 3px ring as `Input`, red when the code is invalid.
- A character that does not fit the `type` is not accepted.

### Screen readers

- Each cell is announced with its place: "pin code 1 of 6". The separators are hidden.
- The cells do not take their name from the `FieldLabel`, so the label has to be read before them.

### Your part

- Do: Put a visible label and the instruction right before the cells.
- Do: Set `error` on the component and say what is wrong in a `FieldError`. The invalid state of a `Field` does not reach the cells.
- Do: Keep paste working. Most codes arrive by copy and paste.
- Don't: Expire the code without saying so. Say how long it lives in the description.

## Related

- `PasswordInput`: for a secret the user knows.
- `Input`: for a number the user keeps.
- `Field`: the label, the description and the "Resend code" action.
- [Auth page](/patterns/auth-page): where the code step sits in sign in.
