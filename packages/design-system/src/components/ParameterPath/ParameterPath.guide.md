---
examples: [NoEncoding, Header, Cookie, PathIndexBola, NoMethod, DeepNestedTruncated, ExpandableTruncated, Gallery]
---

## About

ParameterPath shows where in a request a parameter lives: the method, then each container down to the parameter itself, then the encoding. `POST`, JSON, `nginx_config`, BASE64. It is used in attack details, security events and API structure views. The last segment is the parameter, so it is drawn stronger than the rest.

You pass the parts and the component draws the chips and the joints. A path that does not fit keeps its first and last segments, folds the middle into an ellipsis and shows the whole path in a tooltip.

| Option | What it gives |
| --- | --- |
| `method` | The `HttpMethod` chip in front. Leave it out when the row already states the method |
| `segments` | The containers and the parameter, from the outside in |
| `encoding` | A dashed chip at the end, such as `BASE64` |
| `attack` | A red bolt on the last segment: this parameter was hit |
| `expandable` | A click on a cut path opens every segment in place |
| `copyFormat` | What a copy puts on the clipboard. By default a `FilterInput` query |

## Best practices

- Do: Use for the place of a parameter inside a request: body, header, cookie, query, path index.
- Do: Pass the parts as data. Never assemble a method chip, arrows and text by hand.
- Do: Set `attack` only where the path is shown as the target of an attack. In a neutral API view leave it off.
- Do: Let the component cut a long path. It measures the real width and keeps the first and the last segment.
- Do: Use `expandable` on roomy detail pages, where reading every segment in place helps.
- Don't: Use for an endpoint such as `GET /api/users`. Use `HttpMethod` with the path in `Code` instead.
- Don't: Use for one parameter name with no path. Use `Code` instead.
- Don't: Add a copy button or a tooltip of your own. Both are built in.
- Don't: Place it inside an element with `user-select: none`. Copying then yields nothing.

### Segments are places in the request, not the URL

The first segment names the container, the last one names the parameter.

```dodont
do: RequestLocation | Body, then field: the reader sees where the value sits in the request.
dont: UrlAsSegments | A URL split into segments reads as nested containers and highlights the wrong part.
```

## Content

- Write segments as they appear in the request: `X-Forwarded-For`, `session_id`. Do not change their case.
- Name the container in the first segment: `JSON`, `header`, `cookie`, `query`, `path`.
- Write the encoding in uppercase: `BASE64`.

## Accessibility

ParameterPath is static text by default. With `expandable`, a path that was cut becomes a button that opens and closes it.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to a cut, expandable path |
| [[Enter]] | Opens the full path, or folds it back |
| [[Space]] | Opens the full path, or folds it back |

### Focus

- Only a path that is both cut and `expandable` takes focus. A path that fits has no focus stop.
- A click that ends a text selection does not toggle the path, so selecting text to copy is safe.

### Screen readers

- An expandable path is announced as a button with its open or closed state.
- The ellipsis is labeled "Collapsed segments".
- The bolt of `attack` is hidden from screen readers.

### Your part

- Do: Say that the parameter was attacked in text near the path. The bolt alone is not announced.
- Do: Say what the path is in a label or a column heading, such as "Parameter".
- Don't: Rely on the tooltip of a cut path where it is not `expandable`. It opens on hover only.

## Related

- `HttpMethod`: the method chip, and endpoints with a plain path.
- `FilterInput`: where a copied path is pasted as a query.
- `Code`: a single parameter name.
