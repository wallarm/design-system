---
examples: [AllCategories, RealWorldCodes, Sizes, WildcardGroups, UnknownCodeFallsBackToSlate]
---

## About

ResponseCode shows an HTTP status code, `200`, `404`, `5XX`, as a small colored chip in code type. Use it wherever a status code appears: request logs, endpoint lists, rule conditions, filters. It is a `Badge` whose color comes from the class of the code, so the eye sorts a column before it reads the numbers.

The color follows the first digit. A mask such as `4XX` or `40X` counts as well as a number, in either case of the letter.

| Option | Values |
| --- | --- |
| Code | A number or a string: `200`, `'404'`, `'5XX'`, `'40X'` |
| Color | 1xx slate, 2xx green, 3xx blue, 4xx amber, 5xx red |
| Outside 100 to 599 | Printed as it is, in slate |
| Size | `medium` (default, 20px), `large` (24px) |

## Best practices

- Do: Use for every HTTP status code on screen, so a class always has the same color.
- Do: Use a mask, `4XX`, where the interface talks about a whole class: filters, suggestions, totals.
- Do: Match the size to the neighbors, and keep it equal to the `HttpMethod` beside it.
- Do: Pass an unexpected value as it is. It is shown in slate, never dropped.
- Don't: Use for codes that are not HTTP statuses: exit codes, gRPC codes, internal error names. Use `Badge` with `textVariant='code'` instead.
- Don't: Use for how many responses there were. Use `FormatNumber` or `NumericBadge` instead, beside the code.
- Don't: Use for the outcome of a request, such as "Blocked" or "Allowed". Use `Badge` instead.
- Don't: Make the chip a click target. The row, a `Link` or a menu item carries the click.

### The color states the class, not the outcome

A 403 that stopped an attack is still a client error, so it stays amber. The outcome is said beside it.

```dodont
do: ClassColor | The code keeps its class color. A separate badge tells the outcome.
dont: OutcomeColor | A hand-colored 403 breaks the rule that red means a server error.
```

## Accessibility

ResponseCode is static text in a chip, with nothing to operate.

### Screen readers

- The code is read as plain text.
- The color and the class it stands for are not announced.

### Your part

- Do: Add the reason phrase in text where the reader may not know the code: "404 Not found".
- Do: Put the click and the focus on the parent when the row leads somewhere.
- Don't: Use the color without the code to mark success or failure.

## Related

- `HttpMethod`: the method that travels with the code.
- `Badge`: a status or an outcome in words, and codes that are not HTTP.
- `FilterInput`: where masks such as `4XX` come from.
