// The DS CodeEditor's exports. Twinned: the root (on the lab CodeSnippetFrame), the content (loads
// the lab engine) and, inside the engine, the search extension and its panel (lab Input,
// ToggleButton, Button). The rest is the DS files: context, hook, completions, keyboard hint, types
// and every other engine module (none reaches Ark). The chrome around it is the lab CodeSnippet's.
export { useCodeEditor } from '../../../components/CodeEditor/hooks/useCodeEditor';
export { httpCompletions } from '../../../components/CodeEditor/lib/httpCompletions';
export { CODE_EDITOR_KEYBOARD_HINT } from '../../../components/CodeEditor/lib/keyboardHint';
export type {
  CodeEditorApi,
  CodeEditorCompletion,
  CodeEditorCompletionContext,
  CodeEditorCompletionSource,
  CodeEditorDiagnostic,
  CodeEditorFolds,
  CodeEditorHttpContext,
  CodeEditorLanguage,
  CodeEditorPosition,
  JsonSchema,
} from '../../../components/CodeEditor/types';
export { CodeEditorContent, type CodeEditorContentProps } from './CodeEditorContent';
export {
  CodeEditorRoot,
  type CodeEditorRootProps,
  type CodeEditorRootProps as CodeEditorProps,
} from './CodeEditorRoot';
