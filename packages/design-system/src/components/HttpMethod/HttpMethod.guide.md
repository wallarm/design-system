---
examples: [AllMethods, Sizes, UnknownMethodFallsBackToSlate]
---

## About

HttpMethod shows an HTTP method, `GET`, `POST`, `DELETE`, as a small colored chip in code type. Use it wherever a method appears: endpoint lists, request logs, rule conditions, attack details. It is a `Badge` with the color already decided, so a method looks the same on every screen.

Each of the seven known methods has its own color, and the color is not a choice. Any other string is printed as it is, in slate.

| Option | Values |
| --- | --- |
| Method | `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`, or any other string |
| Color | green, yellow, blue, violet, rose, teal, slate, in that order; slate for anything else |
| Size | `medium` (default, 20px), `large` (24px) |

## Best practices

- Do: Use for every HTTP method on screen, so the color always means the same method.
- Do: Pass the method in uppercase. Matching is exact: `get` is printed in lowercase and in slate.
- Do: Match the size to the neighbors, and keep it equal to the `ResponseCode` beside it.
- Do: Pass an unusual verb such as `TRACE` as it is. It is shown in slate, never dropped.
- Don't: Use for operations that are not HTTP methods: a GraphQL operation, a gRPC call, a job type. Use `Badge` with `textVariant='code'` instead.
- Don't: Build a method chip from `Badge` with a color of your own. Use `HttpMethod` instead: the colors are fixed.
- Don't: Use for choosing a method in a form. Use `Select` or `SegmentedControl` instead.
- Don't: Make the chip a click target. The row, a `Link` or a menu item carries the click.

### Pass the method in uppercase

The color is found by the exact uppercase name.

```dodont
do: UppercaseMethod | DELETE gets its own color and reads as the destructive method.
dont: LowercaseMethod | The lowercase name is not recognized: it falls back to slate and loses its meaning.
```

## Accessibility

HttpMethod is static text in a chip, with nothing to operate.

### Screen readers

- The method name is read as plain text.
- The color is not announced. Nothing is lost: the name is the whole message.

### Your part

- Do: Keep the method next to the path or the request it belongs to, so it is read in context.
- Do: Put the click and the focus on the parent when the row leads somewhere.
- Don't: Use the color without the name, for example as a dot in a legend.

## Related

- `ResponseCode`: the status code that travels with the method.
- `ParameterPath`: a method followed by the place of a parameter in the request.
- `Badge`: a code chip for values that are not HTTP methods.
