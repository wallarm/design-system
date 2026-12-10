---
examples: [AllUnmet, PartiallyMet, AllMet, Interactive]
---

## About

PasswordComplexity is the list of rules a new password has to meet, ticked off as the user types. It sits under the password field on sign-up, reset and change-password screens.

It only draws the list. You check the password yourself and pass each rule with `met` set to true or false; the `passwordValidators` helpers shipped with it cover the usual checks. A met rule gets a green check and a struck-through label, so the rules still to do stand out.

| Option | Values |
| --- | --- |
| Rules | `length`, `uppercase`, `lowercase`, `number`, `symbol`, `match` |
| Rule state | not met (muted dot), met (green check, label struck through) |
| Content | one short label a rule |
| Helpers | `minLength`, `hasUppercase`, `hasLowercase`, `hasNumber`, `hasSymbol`, `passwordsMatch` |

## Best practices

- Do: Show the rules from the moment the password field appears. The user sees them before typing, not after a failed submit.
- Do: Recompute `met` on every keystroke, so each rule ticks off as soon as it is met.
- Do: Keep the same rules in the same order everywhere a password is created.
- Do: Add the `match` rule when the form has a "Confirm password" field.
- Don't: Use for a single validation message under a field. Use `Field` with its error text instead.
- Don't: Use for a general checklist or a list of steps. Use `List` or `Stepper` instead.
- Don't: Hide met rules. The struck-through rows show progress.

## Content

- One rule a row, starting with the requirement: "At least 8 characters", "One number (0-9)".
- Put the number or an example in the label, so the rule can be checked by eye.
- Sentence case, no period at the end.

### Name the exact requirement

A rule says what to type, not how good the password should be.

```dodont
do: ExactRules | Each rule can be checked by eye while typing.
dont: VagueRules | "Strong" and "hard to guess" cannot be ticked off, so the user has to guess.
```

## Accessibility

PasswordComplexity is a static list. It takes no focus and has no keyboard interaction.

### Screen readers

- The rules are read as a list, one item a rule, with the label as its text.
- The dot and the check are decorative and hidden. Met and not met are shown only by the icon, the color and the strikethrough, so the state of a rule is not announced.

### Your part

- Do: Keep a text error on the password field when the form is submitted with rules not met. The list alone does not tell a screen reader user what failed.
- Do: Give the password field a visible label. The list describes the field, it does not name it.
- Do: Write labels that make sense without the icon: "At least 8 characters".
- Don't: Rely on the list to block the form. Validate on submit as well.

## Related

- `Input`: the password field the list sits under.
- `Field`: the label and the error message of the password field.
- `List`: a plain list with no met state.
- [Auth page](/patterns/auth-page): where sign-up and password reset forms live.
