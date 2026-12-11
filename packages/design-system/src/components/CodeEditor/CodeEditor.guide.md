---
examples: [WithHeader, LineNumbersAndStartingLine, HttpRequestWithPrism, SyntaxErrors, Diff, ReadOnly, Tabs, ShowMore]
---

## About

CodeEditor is a block of code the user can change: a rule in JSON or YAML, an HTTP request to replay, a script. It looks exactly like `CodeSnippet` and reuses its header, tabs, action buttons and "Show more". When the code is only read, use `CodeSnippet`: the editing engine is heavy and loads only on a page that renders the editor.

It behaves like any input: `value` and `onChange`. On top of typing it gives search and replace, folding, error underlines, autocomplete and a diff.

| Option | What it gives |
| --- | --- |
| `value`, `onChange` | The document and the handler for the user's edits |
| `language` | Structure and checks for HTTP, JSON, YAML, Bash, JavaScript, TypeScript, Python, Lua or plain text |
| `readOnly` | Code that can be selected, searched and copied, but not changed here |
| `original` | Diff mode: added and removed lines against this text |
| `schema` | JSON Schema checks and hints for a JSON document or a JSON body |
| `maxLines` | A height limit with a "Show more" button |

## Anatomy

| Element | Description |
| --- | --- |
| `CodeEditorRoot` | Required. Takes the document and every option. |
| `CodeEditorContent` | Required. The typing surface. `lineNumbers` adds the number column. |
| `CodeSnippetHeader` | Optional. The same top bar as in `CodeSnippet`, with a title or tabs. |
| `CodeSnippetActions` | Optional. The copy, wrap and full screen buttons of `CodeSnippet`. |

## Best practices

- Do: Use for code or structured text the user writes or corrects in place.
- Do: Set `language`, so the user gets structure, folding and syntax errors.
- Do: Give each tab its own `documentId`. Every document then keeps its own undo history and cursor.
- Do: Use `readOnly` for a value that can change elsewhere but not on this screen.
- Don't: Use for code that is only read. Use `CodeSnippet` instead.
- Don't: Use for one line of text or a short value. Use `Input` or `Textarea` instead.
- Don't: Use for a few known settings. Build a form with `Field` instead of asking for raw JSON.
- Don't: Change the syntax colors. They come from the same tokens as `CodeSnippet`.

## Content

- Name the editor by what it holds: "Rule definition", "Request".
- Start with a working example or the current value, not an empty box.

## Accessibility

The editor is a multi-line text box that works from the keyboard, with one catch: [[Tab]] indents, so leaving the editor takes a key of its own.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Indents. It does not leave the editor |
| [[Esc]] then [[Tab]] | Moves focus out of the editor |
| [[Ctrl]] [[M]] | Switches [[Tab]] between indenting and moving focus. On macOS: [[Alt]] [[Shift]] [[M]] |
| [[Ctrl]] [[F]] | Opens search and replace. On macOS: [[Cmd]] [[F]] |
| [[Ctrl]] [[Space]] | Opens autocomplete |
| [[Esc]] | Closes autocomplete or search, then leaves full screen |

### Focus

- The typing surface is one tab stop. The buttons around it are separate stops.
- A read-only editor cannot be focused and shows no caret. Its text can still be selected with the mouse and copied with the copy button.

### Screen readers

- The typing surface is announced as a text box. Its name comes from `aria-label` or `aria-labelledby` on `CodeEditorContent`. Without one, a warning is logged during development.
- Folding a region, search matches and replacements are announced.
- The controls of the search panel are named: "Find", "Replace", "Next match", "Close search".

### Your part

- Do: Give `CodeEditorContent` an `aria-label` or point `aria-labelledby` at a visible label.
- Do: Show `CODE_EDITOR_KEYBOARD_HINT` near the editor and link it with `aria-describedby`. It tells how to leave with the keyboard.
- Do: Repeat errors that block saving as text outside the editor. An underline is easy to miss.

## Related

- `CodeSnippet`: the same block for code that is only read.
- `Textarea`: plain text of several lines.
- `Input`: one line of text.
