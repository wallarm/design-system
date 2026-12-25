---
examples: [WithLineNumbers, LineColors, WithHeader, WithTabsAndActions, WithFloatingActions, ShowMore, HTTPRequestWithFolding, TypescriptWithPrism, Default]
---

## About

CodeSnippet is a block of code to read and copy, never to edit: an install command, a config, an HTTP request or response. The same folder holds `InlineCodeSnippet`, a small chip for a command or a name inside a sentence. For plain monospace text with no background, use `Code`. For code the user changes, use `CodeEditor`.

The block is assembled from parts around one `code` string. A header, tabs, line numbers and the copy, wrap and full screen buttons are added when needed.

| Option | What it gives |
| --- | --- |
| `code`, `language` | The text and the language used for highlighting |
| `size` | 12px (`sm`, default), 14px (`md`) or 16px (`lg`) code |
| `lines` | A color, a prefix or a text style for single lines |
| `maxLines` | A folded block with a "Show more" button |
| `folds` | Regions that collapse, such as the headers of an HTTP message |
| `CodeSnippetAdapterProvider` | Syntax colors. Without it the code is plain |

## Anatomy

| Element | Description |
| --- | --- |
| `CodeSnippetRoot` | Required. Takes the code and every option. |
| `CodeSnippetContent` | Required. The scrolling area. |
| `CodeSnippetCode` | Required. The code itself. |
| `CodeSnippetLineNumbers` | Optional. The number column, placed before the code. |
| `CodeSnippetHeader` | Optional. A top bar with a `CodeSnippetTitle` or `CodeSnippetTabs`. |
| `CodeSnippetActions` | Optional. Holds `CodeSnippetCopyButton`, `CodeSnippetWrapButton` and `CodeSnippetFullscreenButton`. In the header it sits in the bar; without one it floats at the top right. |

## Best practices

- Do: Use for code the reader copies or studies: a command, a config, a request.
- Do: Add the copy button to anything meant to be pasted.
- Do: Set `language` to match the code. Without it the block is plain text, with no highlighting.
- Do: Add a title when the code belongs to a file: "install.sh".
- Do: Switch `code`, and `language` when it differs, yourself when a tab changes. The tabs hold no content.
- Don't: Use for a command inside a sentence. Use `InlineCodeSnippet`, from the same folder.
- Don't: Use for code the user edits. Use `CodeEditor` instead.
- Don't: Use for one short value with a meaning of its own. Use `Ip`, `HttpMethod`, `ResponseCode` or `ParameterPath` instead.
- Don't: Recolor the syntax or invent line colors. Both come from the design tokens.

### Mark only the line that matters

Line colors point at one place in the code. When every line is colored, nothing is marked.

```dodont
do: OneMarkedLine | One line is marked, so the eye goes to the payload.
dont: EveryLineMarked | Every line is marked, and the payload is lost again.
```

## Content

- A title is the file name or what the code is: "install.sh", "Request".
- A tab is named after the tool or the language: "npm", "curl", "Python".
- Show code that runs as it is.

### Fullscreen motion

Fullscreen enters with an opacity fade and scale from .96 to 1 over the `overlay` token (200ms), using `ease-panel`. The backdrop fades over the same interval. Reduced motion retains the fade and removes scaling. Exit is immediate: the persistent host moves back inline with its contents and focus intact, without an exit animation competing with the focus trap. The shared frame also supplies this behavior to CodeEditor. Inline copyable snippets transition their hover and pressed colours.

## Accessibility

The code is plain text that any screen reader can read, and every control on the block is a real button.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves to the header tabs, the action buttons, the fold toggles and "Show more" |
| [[←]] [[→]] | Move between the header tabs |
| [[Enter]] or [[Space]] | Presses the button in focus |
| [[Esc]] | Leaves full screen |

### Focus

- In full screen, focus is kept inside the block. Leaving it returns focus to the full screen button.

### Screen readers

- The buttons are named: "Copy code", "Toggle line wrapping", "Enter full screen" and "Exit full screen".
- A fold toggle says what it does and to what: "Collapse" or "Expand" with the name of the region, and reports its state.
- A copyable `InlineCodeSnippet` copies on click only. It is not a button and cannot be reached with [[Tab]].

### Your part

- Do: Say in the text around the block what the code is. A title is not announced as a label of the code.
- Do: Explain a colored line in words nearby. The color alone is not announced.
- Do: Give a keyboard user another way to copy an inline value that matters, such as a block with a copy button.

## Related

- `CodeEditor`: the same block, editable.
- `Code`: monospace text with no background and no copy.
- `Copyable`: click to copy for any other value.
- `Tabs`: the component behind the header tabs.
