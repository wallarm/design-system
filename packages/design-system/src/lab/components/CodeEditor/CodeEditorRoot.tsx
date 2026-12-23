// components/CodeEditor/CodeEditorRoot.tsx on the lab CodeSnippetFrame (a behaviors layer and focus trap
// where DS has Zag's); only the imports change.
import type { HTMLAttributes, ReactNode, Ref } from 'react';
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { VariantProps } from 'class-variance-authority';
import {
  CodeEditorContext,
  type CodeEditorContextValue,
} from '../../../components/CodeEditor/CodeEditorContext';
import type { EditorHandle } from '../../../components/CodeEditor/engine/types';
import type {
  CodeEditorApi,
  CodeEditorCompletionSource,
  CodeEditorDiagnostic,
  CodeEditorFolds,
  CodeEditorLanguage,
  JsonSchema,
} from '../../../components/CodeEditor/types';
import { plainAdapter } from '../../../components/CodeSnippet/adapters/plain';
import type { SyntaxAdapter } from '../../../components/CodeSnippet/adapters/types';
import type {
  CodeSnippetSize,
  LineConfig,
} from '../../../components/CodeSnippet/CodeSnippetContext';
import {
  CodeSnippetFrameContext,
  type CodeSnippetFrameContextValue,
} from '../../../components/CodeSnippet/CodeSnippetFrameContext';
import { CodeSnippetShowMoreButton } from '../../../components/CodeSnippet/CodeSnippetShowMoreButton';
import { codeSnippetRootVariants } from '../../../components/CodeSnippet/classes';
import { useAdapter } from '../../../components/CodeSnippet/hooks';
import {
  getHiddenLineCount,
  hasExplicitShowMoreButton,
  isClamped,
} from '../../../components/CodeSnippet/lib/showMore';
import { useControlled } from '../../../hooks/useControlled';
import { cn } from '../../../utils/cn';
import { type TestableProps, TestIdProvider } from '../../../utils/testId';
import { CodeSnippetFrame } from '../CodeSnippet/lib/CodeSnippetFrame';

type CodeEditorRootNativeProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'onChange' | 'defaultValue' | 'onCopy'
>;

export interface CodeEditorRootProps
  extends CodeEditorRootNativeProps,
    TestableProps,
    VariantProps<typeof codeSnippetRootVariants> {
  /** Root element, including in fullscreen */
  ref?: Ref<HTMLDivElement>;
  /** Controlled document */
  value?: string;
  /** Uncontrolled initial document (controlled vs uncontrolled is locked on first render) */
  defaultValue?: string;
  /** Fired for user edits only, never for external `value` syncs */
  onChange?: (value: string) => void;
  /** Passed verbatim to the syntax adapter; selects the structural parser */
  language?: CodeEditorLanguage;
  /**
   * Document identity: changing it swaps to that document's cached state (undo history,
   * selection, folds). Requires a controlled `value`: when the id changes, `value` must already
   * hold that document's text (an uncached id starts from `value`). In uncontrolled mode the new
   * document would be seeded with the previous document's text.
   */
  documentId?: string;
  /** Non-editable and unfocusable content; text remains selectable, searchable and copyable */
  readOnly?: boolean;
  /** Offsets gutter numbers; `lines`, `folds`, `diagnostics` use absolute numbers */
  startingLineNumber?: number;
  /**
   * Per-line configuration keyed by absolute line number (static, see spec D6).
   * Compared by identity: memoise it (or hoist it to a constant) — a new object
   * every render reconfigures the lines and gutters on every render.
   */
  lines?: Record<number, LineConfig>;
  /**
   * Fold regions, or a function re-run after edits; collapsed state is kept by `id`.
   * Compared by identity: memoise the array or pass a stable function (e.g. `getHttpFolds`) —
   * an inline array/arrow reconfigures folds on every render and bypasses the re-run debounce.
   */
  folds?: CodeEditorFolds;
  /** Controlled line wrapping */
  wrapLines?: boolean;
  /** Uncontrolled initial line wrapping */
  defaultWrapLines?: boolean;
  /** Fired when the wrap button toggles wrapping */
  onWrapLinesChange?: (wrap: boolean) => void;
  /** Height clamp in rows; auto-renders `CodeSnippetShowMoreButton` unless one is a direct child */
  maxLines?: number;
  /** Enables diff mode against this text */
  original?: string;
  /** JSON Schema for the document (`json`) or the JSON body (`http`) */
  schema?: JsonSchema;
  /**
   * Consumer completion sources, added after the built-in ones. Compared by identity: a new
   * array reconfigures autocomplete and closes an open list, so keep it stable (module constant
   * or `useMemo`).
   */
  completions?: CodeEditorCompletionSource[];
  /** External diagnostics, merged with syntax and schema ones */
  diagnostics?: CodeEditorDiagnostic[];
  /** Fired when the merged diagnostics change */
  onDiagnosticsChange?: (diagnostics: CodeEditorDiagnostic[]) => void;
  /** Imperative handle */
  apiRef?: Ref<CodeEditorApi>;
  /** Nonce for the style tags the editor injects */
  cspNonce?: string;
  /** Fired by `CodeSnippetCopyButton` after a copy, with the current document */
  onCopy?: (value: string) => void;
  /** Chrome (header, floating actions, show more) and `CodeEditorContent` */
  children?: ReactNode;
}

const EMPTY_LINES: Record<number, LineConfig> = {};
const EMPTY_COMPLETIONS: CodeEditorCompletionSource[] = [];
const EMPTY_DIAGNOSTICS: CodeEditorDiagnostic[] = [];

// plainAdapter ignores the language, so any language reads as plain text.
const anyLanguagePlainAdapter: SyntaxAdapter<string> = {
  ...plainAdapter,
  highlight: code => plainAdapter.highlight(code, 'text'),
};
const ROW_HEIGHT = 20;
const VERTICAL_PADDING = 16;

const countLines = (value: string): number => {
  let count = 1;
  for (let index = value.indexOf('\n'); index !== -1; index = value.indexOf('\n', index + 1)) {
    count += 1;
  }
  return count;
};

interface LatestProps {
  value: string;
  onChange: ((value: string) => void) | undefined;
  onDiagnosticsChange: ((diagnostics: CodeEditorDiagnostic[]) => void) | undefined;
  onWrapLinesChange: ((wrap: boolean) => void) | undefined;
  onCopy: ((value: string) => void) | undefined;
}

/**
 * Editable code surface (CodeMirror 6, lazy-loaded) that looks like CodeSnippet and reuses
 * its chrome: syntax-adapter colours, gutters, lines, folds, copy/wrap/fullscreen/show-more,
 * plus find/replace, diagnostics, JSON Schema, autocomplete and diff against an original.
 *
 * @remarks Layout: like CodeSnippetRoot, the root renders inside a `display: contents` wrapper
 * (`data-slot='code-snippet-frame'`, the persistent fullscreen portal host), so a parent's
 * `space-*` / `divide-*` utilities and child selectors (`first:`, `last:`, `[&>*]:`) do not reach
 * the editor. Put spacing on the editor's own `className` (e.g. `mt-16`) or use `gap` on the parent.
 */
export const CodeEditorRoot = ({
  ref,
  value: valueProp,
  defaultValue = '',
  onChange,
  language = 'text',
  documentId,
  size = 'sm',
  readOnly = false,
  startingLineNumber = 1,
  lines = EMPTY_LINES,
  folds,
  wrapLines: wrapLinesProp,
  defaultWrapLines = false,
  onWrapLinesChange,
  maxLines = 0,
  original,
  schema,
  completions = EMPTY_COMPLETIONS,
  diagnostics = EMPTY_DIAGNOSTICS,
  onDiagnosticsChange,
  apiRef,
  cspNonce,
  onCopy,
  className,
  children,
  'data-testid': testId,
  ...props
}: CodeEditorRootProps) => {
  const adapterContext = useAdapter();
  const adapter = adapterContext?.adapter ?? anyLanguagePlainAdapter;

  const [valueState, setValue] = useControlled<string>({
    controlled: valueProp,
    default: defaultValue,
  });
  const value = valueState ?? '';

  const [wrapState, setWrapState] = useControlled<boolean>({
    controlled: wrapLinesProp,
    default: defaultWrapLines,
  });
  const wrapLines = wrapState ?? false;

  const [isExpanded, setIsExpanded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [engineRows, setEngineRows] = useState<number | null>(null);

  const latest = useRef<LatestProps>({
    value,
    onChange,
    onDiagnosticsChange,
    onWrapLinesChange,
    onCopy,
  });
  useEffect(() => {
    latest.current = { value, onChange, onDiagnosticsChange, onWrapLinesChange, onCopy };
  });

  const documentIdWithoutValue = documentId !== undefined && valueProp === undefined;
  const warnedDocumentId = useRef(false);
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;
    if (!documentIdWithoutValue || warnedDocumentId.current) return;
    warnedDocumentId.current = true;
    // biome-ignore lint/suspicious/noConsole: dev-only authoring guard.
    console.warn(
      "[CodeEditor] `documentId` requires a controlled `value`: in uncontrolled mode a new document starts from the previous document's text.",
    );
  }, [documentIdWithoutValue]);

  const handleRef = useRef<EditorHandle | null>(null);

  const [api] = useState<CodeEditorApi>(() => ({
    focus: () => handleRef.current?.api.focus(),
    getValue: () => handleRef.current?.api.getValue() ?? latest.current.value,
    insertText: text => handleRef.current?.api.insertText(text),
    openSearch: () => handleRef.current?.api.openSearch(),
    foldAll: () => handleRef.current?.api.foldAll(),
    unfoldAll: () => handleRef.current?.api.unfoldAll(),
  }));

  useImperativeHandle(apiRef, () => api, [api]);

  const [callbacks] = useState<CodeEditorContextValue['callbacks']>(() => ({
    onChange: next => {
      setValue(next);
      latest.current.onChange?.(next);
    },
    onDiagnosticsChange: next => latest.current.onDiagnosticsChange?.(next),
    onVisibleRowCountChange: rows => setEngineRows(rows),
  }));

  const setHandle = useCallback((handle: EditorHandle | null) => {
    handleRef.current = handle;
    if (handle === null) setEngineRows(null);
  }, []);

  const setWrapLines = useCallback(
    (wrap: boolean) => {
      setWrapState(wrap);
      latest.current.onWrapLinesChange?.(wrap);
    },
    [setWrapState],
  );

  const getCode = useCallback(() => api.getValue(), [api]);
  const notifyCopied = useCallback(() => latest.current.onCopy?.(api.getValue()), [api]);

  const lineCount = useMemo(() => countLines(value), [value]);
  const hiddenLineCount = getHiddenLineCount(engineRows ?? lineCount, maxLines);
  const maxHeight = isClamped(hiddenLineCount, isExpanded)
    ? maxLines * ROW_HEIGHT + VERTICAL_PADDING
    : null;
  const resolvedSize: CodeSnippetSize = size ?? 'sm';

  const frameValue = useMemo<CodeSnippetFrameContextValue>(
    () => ({
      size: resolvedSize,
      getCode,
      notifyCopied,
      wrapLines,
      setWrapLines,
      isFullscreen,
      setIsFullscreen,
      maxLines,
      isExpanded,
      setIsExpanded,
      hiddenLineCount,
    }),
    [
      resolvedSize,
      getCode,
      notifyCopied,
      wrapLines,
      setWrapLines,
      isFullscreen,
      maxLines,
      isExpanded,
      hiddenLineCount,
    ],
  );

  const options = useMemo<CodeEditorContextValue['options']>(
    () => ({
      value,
      documentId,
      language,
      readOnly,
      wrapLines,
      startingLineNumber,
      lines,
      folds,
      adapter,
      original,
      schema,
      completions,
      diagnostics,
      testId,
      cspNonce,
      maxHeight,
    }),
    [
      value,
      documentId,
      language,
      readOnly,
      wrapLines,
      startingLineNumber,
      lines,
      folds,
      adapter,
      original,
      schema,
      completions,
      diagnostics,
      testId,
      cspNonce,
      maxHeight,
    ],
  );

  const editorContext = useMemo<CodeEditorContextValue>(
    () => ({ options, callbacks, setHandle, api }),
    [options, callbacks, setHandle, api],
  );

  return (
    <TestIdProvider value={testId}>
      <CodeSnippetFrameContext.Provider value={frameValue}>
        <CodeEditorContext.Provider value={editorContext}>
          <CodeSnippetFrame
            {...props}
            ref={ref}
            data-slot='code-editor'
            data-testid={testId}
            className={cn(
              codeSnippetRootVariants({ size }),
              'focus-within:ring-focus-primary focus-within:ring-2',
              className,
            )}
            isFullscreen={isFullscreen}
            setIsFullscreen={setIsFullscreen}
          >
            {children}
            {maxLines > 0 && !hasExplicitShowMoreButton(children) && <CodeSnippetShowMoreButton />}
          </CodeSnippetFrame>
        </CodeEditorContext.Provider>
      </CodeSnippetFrameContext.Provider>
    </TestIdProvider>
  );
};

CodeEditorRoot.displayName = 'CodeEditorRoot';
