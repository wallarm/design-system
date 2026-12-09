# Lab AssistantMessage — API sketch

`AssistantMessage`, `AssistantMessageContent`, `AssistantMessageLoader`, `AssistantMessageError`
and `AssistantMessageMarkdownTable` are the DS files re-exported (an `article`, plain divs with
`status` / `alert` roles, a table frame: no Ark), so 1:1 by construction. `AssistantMessageMarkdown`
is the DS renderer copied with the lab parts as its defaults; its code block, inline code and link
are the DS files on lab twins. Same props, same test ids.

## Parts

| Part | Built on | `data-slot` | Test id |
| --- | --- | --- | --- |
| `AssistantMessage`, `…Content`, `…Loader`, `…Error`, `…MarkdownTable` | DS, re-exported | DS | DS (`--assistant-message`, `--content`, `--loader`, `--error`, `--table`) |
| `AssistantMessageMarkdown` | the DS renderer and lexer (`components/AssistantMessage/lib/markdown`); `hr` is the lab `Separator` | none (renders no wrapper) | none |
| `AssistantMessageMarkdownCodeBlock` | lab `CodeSnippetRoot`, `CodeSnippetContent` (lab ScrollArea), `CodeSnippetCopyButton` (lab Button + Copyable) | `assistant-message-markdown-code-block` | `--code-block`, `--code-block--copy-button` |
| `AssistantMessageMarkdownInlineCode` | lab `InlineCodeSnippet` (behaviors `Slot` + lab Copyable) | `inline-code-snippet` | `--inline-code` |
| `AssistantMessageMarkdownLink` | lab `Link` (behaviors `button` primitive as its `<a>`) | `button` (DS: `assistant-message-markdown-link`) | `--link` |

## Migration from `components/AssistantMessage`

`assistant-message-api` #1: a markdown link's `data-slot` is the kernel's `button`, not
`assistant-message-markdown-link` (`link-api` for the lab Link's behavior). The code block and
inline code differences are the lab CodeSnippet's (`code-snippet-api`).
