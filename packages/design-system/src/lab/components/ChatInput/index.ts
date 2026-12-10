// ChatInput and ChatInputTextarea are the DS files re-exported (a `<form>` and a native `<textarea>`
// with DS's Enter / Esc handling: no Ark), so 1:1 by construction. ChatInputSubmit is rebuilt on the
// lab Tooltip and Button; it reads the same DS context, so it pairs with the re-exported root.
export { ChatInput, type ChatInputProps } from '../../../components/ChatInput/ChatInput';
export {
  ChatInputTextarea,
  type ChatInputTextareaProps,
} from '../../../components/ChatInput/ChatInputTextarea';
export { ChatInputSubmit, type ChatInputSubmitProps } from './ChatInputSubmit';
