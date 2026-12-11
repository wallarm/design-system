// The DS CodeSnippet's exports. Twinned (Ark parts swapped for lab ones): the root (its fullscreen
// frame on the kernel layers), content (lab ScrollArea), tabs (lab Tabs), the copy / wrap /
// fullscreen buttons (lab Button, ToggleButton, Copyable, Tooltip) and InlineCodeSnippet. The rest
// is the DS files, re-exported: they hold no Ark (adapters, contexts, hooks, header, title,
// actions, code, line numbers, the show-more button on the DS Button, fold helpers).
export type {
  HighlightJsLanguage,
  HighlightResult,
  PlainLanguage,
  PrismLanguage,
  ShikiLanguage,
  SyntaxAdapter,
  Token,
  TokenType,
} from '../../../components/CodeSnippet/adapters';
export {
  loadHighlightJsAdapter,
  loadPrismAdapter,
  loadShikiAdapter,
  plainAdapter,
} from '../../../components/CodeSnippet/adapters';
export {
  CodeSnippetActions,
  type CodeSnippetActionsProps,
} from '../../../components/CodeSnippet/CodeSnippetActions';
export {
  CodeSnippetAdapterProvider,
  type CodeSnippetAdapterProviderProps,
} from '../../../components/CodeSnippet/CodeSnippetAdapterProvider';
export {
  CodeSnippetCode,
  type CodeSnippetCodeProps,
} from '../../../components/CodeSnippet/CodeSnippetCode';
export {
  type CodeSnippetContextValue,
  type CodeSnippetSize,
  type LineColor,
  type LineConfig,
  type LineRange,
  type LineTextStyle,
} from '../../../components/CodeSnippet/CodeSnippetContext';
export { type CodeSnippetFrameContextValue } from '../../../components/CodeSnippet/CodeSnippetFrameContext';
export {
  CodeSnippetHeader,
  type CodeSnippetHeaderProps,
} from '../../../components/CodeSnippet/CodeSnippetHeader';
export {
  CodeSnippetLineNumbers,
  type CodeSnippetLineNumbersProps,
} from '../../../components/CodeSnippet/CodeSnippetLineNumbers';
export {
  CodeSnippetShowMoreButton,
  type CodeSnippetShowMoreButtonProps,
} from '../../../components/CodeSnippet/CodeSnippetShowMoreButton';
export {
  CodeSnippetTitle,
  type CodeSnippetTitleProps,
} from '../../../components/CodeSnippet/CodeSnippetTitle';
export {
  useAdapter,
  useCodeSnippet,
  useCodeSnippetFrame,
} from '../../../components/CodeSnippet/hooks';
export {
  type FoldButtonProps,
  type FoldRegion,
} from '../../../components/CodeSnippet/lib/foldUtils';
export {
  getHttpFolds,
  HTTP_FOLD_ID,
  type HttpFoldOptions,
  type HttpFoldSectionOptions,
} from '../../../components/CodeSnippet/lib/httpFolds';
export { CodeSnippetContent, type CodeSnippetContentProps } from './CodeSnippetContent';
export { CodeSnippetCopyButton, type CodeSnippetCopyButtonProps } from './CodeSnippetCopyButton';
export {
  CodeSnippetFullscreenButton,
  type CodeSnippetFullscreenButtonProps,
} from './CodeSnippetFullscreenButton';
export { CodeSnippetRoot, type CodeSnippetRootProps } from './CodeSnippetRoot';
export { CodeSnippetTab, type CodeSnippetTabProps } from './CodeSnippetTab';
export { CodeSnippetTabs, type CodeSnippetTabsProps } from './CodeSnippetTabs';
export { CodeSnippetWrapButton, type CodeSnippetWrapButtonProps } from './CodeSnippetWrapButton';
export { InlineCodeSnippet, type InlineCodeSnippetProps } from './InlineCodeSnippet';
