// The DS AssistantMessage's exports. The message, content, loader, error and table are the DS
// files re-exported (plain markup, no Ark), so 1:1 by construction. The markdown renderer and its
// code block, inline code and link are twinned: the DS files on the lab CodeSnippet and Link.
export {
  AssistantMessage,
  type AssistantMessageProps,
} from '../../../components/AssistantMessage/AssistantMessage';
export {
  AssistantMessageContent,
  type AssistantMessageContentProps,
} from '../../../components/AssistantMessage/AssistantMessageContent';
export {
  AssistantMessageError,
  type AssistantMessageErrorProps,
} from '../../../components/AssistantMessage/AssistantMessageError';
export {
  AssistantMessageLoader,
  type AssistantMessageLoaderProps,
} from '../../../components/AssistantMessage/AssistantMessageLoader';
export {
  AssistantMessageMarkdownTable,
  type AssistantMessageMarkdownTableProps,
} from '../../../components/AssistantMessage/AssistantMessageMarkdownTable';
export {
  AssistantMessageMarkdown,
  type AssistantMessageMarkdownComponents,
  type AssistantMessageMarkdownProps,
  type AssistantMessageMarkdownVariant,
} from './AssistantMessageMarkdown';
export {
  AssistantMessageMarkdownCodeBlock,
  type AssistantMessageMarkdownCodeBlockProps,
} from './AssistantMessageMarkdownCodeBlock';
export {
  AssistantMessageMarkdownInlineCode,
  type AssistantMessageMarkdownInlineCodeProps,
} from './AssistantMessageMarkdownInlineCode';
export {
  AssistantMessageMarkdownLink,
  type AssistantMessageMarkdownLinkProps,
} from './AssistantMessageMarkdownLink';
