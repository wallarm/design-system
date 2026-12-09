# Lab UserMessage — API sketch

The DS `UserMessage` (`components/UserMessage`), re-exported. It reaches no Ark: an `<article>`, a
bubble that measures its own overflow, and a native `<button>` toggle. Same markup, classes and
props, so 1:1 by construction.

## Parts

| Part | Element | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `UserMessage` | `article` (`ref` lands here) | `article` named "You" | `user-message` | the consumer's, or `{base}--user-message` |
| `UserMessageBubble` | `div` | none | `user-message-bubble` | `{testId}--bubble` |
| text | `div` | none | `user-message-text` | `{testId}--text` |
| `UserMessageShowMore` | `button` | `button`, `aria-expanded`, `aria-controls` | none | `{testId}--show-more` |

## Migration from `components/UserMessage`

None: the same API and markup.
