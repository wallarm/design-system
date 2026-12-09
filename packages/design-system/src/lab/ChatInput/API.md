# Lab ChatInput — API sketch

`ChatInput` and `ChatInputTextarea` are the DS files (`components/ChatInput`) re-exported: a
`<form>` and a native `<textarea>` with DS's Enter / Shift+Enter / Esc handling, no Ark. Same
markup, classes and props, so 1:1 by construction. `ChatInputSubmit` is rebuilt on the lab Tooltip
and Button and reads the same DS context. Esc while running is still claimed on `window` in the
capture phase; the lab Drawer and Dialog (behaviors layers) skip a prevented Escape, so it stops the
run without closing them (`ChatInput.ds.test.tsx` → Esc inside a dismissable layer).

## Parts

| Part | Element (`ref` lands on) | Role | `data-slot` | Test id |
| --- | --- | --- | --- | --- |
| `ChatInput` | `form` | none | `chat-input` | the consumer's, or `{base}--input` |
| box | `div` | none | `chat-input-box` | `{testId}--box` |
| context bar | `div` | none | `chat-input-context` | `{testId}--context` |
| disclaimer | `p` | none | `chat-input-disclaimer` | `{testId}--disclaimer` |
| `ChatInputTextarea` | `textarea` | `textbox` | `chat-input-textarea` | `{testId}--textarea` |
| `ChatInputSubmit` | `button` (lab Button, the lab Tooltip's trigger) | `button` | `button` (kernel-owned; DS `chat-input-submit`) | `{testId}--submit`, tooltip `{testId}--submit--content` |

## Migration from `components/ChatInput`

| Today | Lab |
| --- | --- |
| a consumer `id` on `ChatInputSubmit` is shared with Ark through `ids={{ trigger }}`; without one, an auto id | the id stays on the button and the tooltip binds the node; no auto id |
| the submit's `data-slot="chat-input-submit"` | `data-slot="button"` (the lab Button's kernel owns it); no DS class reads it |
