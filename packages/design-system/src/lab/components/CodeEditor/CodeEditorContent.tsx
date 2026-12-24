// components/CodeEditor/CodeEditorContent.tsx loading the lab engine (its search panel is on lab parts);
// only the imports change.
import type { FC, HTMLAttributes, Ref } from 'react';
import { useEffect, useRef, useState } from 'react';

import { flushSync } from 'react-dom';

import {
  codeEditorContentVariants,
  codeEditorFallbackCodeVariants,
  codeEditorFallbackGuttersVariants,
  codeEditorFallbackGutterVariants,
  codeEditorFallbackLineVariants,
  codeEditorFallbackVariants,
  codeEditorHostVariants,
} from '../../../components/CodeEditor/classes';
import { useCodeEditorContext } from '../../../components/CodeEditor/CodeEditorContext';
import type { EditorHandle, EngineOptions } from '../../../components/CodeEditor/engine/types';
import { PortalOutlet } from '../../../components/CodeEditor/lib/PortalOutlet';
import { createPortalRegistry } from '../../../components/CodeEditor/lib/portalRegistry';
import { splitContentProps } from '../../../components/CodeEditor/lib/splitContentProps';
import { useCodeSnippetFrame } from '../../../components/CodeSnippet/hooks';
import { cn } from '../../../utils/cn';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { loadEngine } from './lib/loadEngine';

type CodeEditorContentNativeProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'onChange' | 'contentEditable' | 'role' | 'defaultValue'
>;

export interface CodeEditorContentProps extends CodeEditorContentNativeProps, TestableProps {
  /** Content wrapper element */
  ref?: Ref<HTMLDivElement>;
  /** Show the line-number gutter (CodeSnippet's `<CodeSnippetLineNumbers />` equivalent) */
  lineNumbers?: boolean;
}

const ROW_HEIGHT = 20;
const VERTICAL_PADDING = 16;

interface FallbackRow {
  number: number;
  text: string;
}

interface FallbackGutters {
  stick: boolean;
  folds: boolean;
  prefix: boolean;
}

/** Which engine gutters will render besides line numbers (mirrors `guttersExtension`). */
const fallbackGuttersFor = (
  options: Pick<EngineOptions, 'lines' | 'original' | 'folds'>,
): FallbackGutters => {
  const configs = Object.values(options.lines);
  const diff = options.original !== undefined;
  const { folds } = options;
  return {
    stick: diff || configs.some(line => line.color != null),
    folds: folds !== undefined && !(Array.isArray(folds) && folds.length === 0),
    prefix: diff || configs.some(line => line.prefix != null),
  };
};

const buildFallbackRows = (
  value: string,
  startingLineNumber: number,
  maxHeight: number | null,
): FallbackRow[] => {
  const lines = value.split('\n');
  const visible =
    maxHeight === null
      ? lines
      : lines.slice(0, Math.max(0, Math.round((maxHeight - VERTICAL_PADDING) / ROW_HEIGHT)));
  return visible.map((text, index) => ({ number: startingLineNumber + index, text }));
};

/**
 * Editing surface of `CodeEditorRoot`. Loads the CodeMirror engine on mount and
 * shows the value as static text until it is ready. `data-*`, `aria-*`, `id`,
 * `title` and `tabIndex` land on the typing surface; `className`, `style`, `ref`
 * and event handlers stay on this wrapper (events from the editor bubble to it).
 */
/** The routed content attributes back from their JSON key: string values only. */
const parseContentAttributes = (attributesKey: string): Record<string, string> => {
  const parsed: unknown = JSON.parse(attributesKey);
  return Object.fromEntries(
    Object.entries(parsed ?? {}).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
};

export const CodeEditorContent: FC<CodeEditorContentProps> = ({
  ref,
  lineNumbers = false,
  className,
  'data-testid': testIdProp,
  ...props
}) => {
  const testId = useTestId('content', testIdProp);
  const fallbackTestId = useTestId('fallback');
  const fallbackGuttersTestId = useTestId('fallback-gutters');
  const { options, callbacks, setHandle } = useCodeEditorContext();
  const { isFullscreen } = useCodeSnippetFrame();
  const [registry] = useState(createPortalRegistry);
  const [handle, setLocalHandle] = useState<EditorHandle | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);

  const { contentAttributes: routedAttributes, wrapperProps } = splitContentProps(props);
  // Stable identity while the attribute values are unchanged, so the engine does not reconfigure per render.
  const attributesKey = JSON.stringify(routedAttributes);
  const contentAttributes = parseContentAttributes(attributesKey);
  const optionsRef = useRef<EngineOptions>({ ...options, lineNumbers, contentAttributes });

  // Keyed by the attribute values (attributesKey), not the parsed object's identity.
  useEffect(() => {
    optionsRef.current = {
      ...options,
      lineNumbers,
      contentAttributes: parseContentAttributes(attributesKey),
    };
  }, [options, lineNumbers, attributesKey]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let created: EditorHandle | null = null;

    loadEngine().then(
      engine => {
        if (cancelled) return;
        created = engine.createEditor(host, optionsRef.current, {
          ...callbacks,
          portals: registry,
        });
        // Commit synchronously: the view is already in the DOM, so a deferred render would paint
        // the fallback and the editor together for a frame (double height).
        const mounted = created;
        flushSync(() => {
          setHandle(mounted);
          setLocalHandle(mounted);
        });
      },
      (error: unknown) => {
        if (cancelled) return;
        console.error(
          '[CodeEditor] Failed to load the editor engine; showing read-only text.',
          error,
        );
        setLoadFailed(true);
      },
    );

    return () => {
      cancelled = true;
      if (created) {
        created.destroy();
        setHandle(null);
      }
      setLocalHandle(null);
    };
  }, [callbacks, registry, setHandle]);

  useEffect(() => {
    handle?.update({
      ...options,
      lineNumbers,
      contentAttributes: parseContentAttributes(attributesKey),
    });
  }, [handle, options, lineNumbers, attributesKey]);

  // Re-measure after mount and after CodeSnippetFrame moves its host in/out of fullscreen (spec §7.9).
  // A passive effect runs after CodeSnippetFrame's layout effect has attached/moved the host, so the
  // measure (scheduled for the next frame) never reads a detached or stale geometry.
  useEffect(() => {
    handle?.view.requestMeasure();
  }, [handle, isFullscreen]);

  const hasAccessibleName =
    contentAttributes['aria-label'] !== undefined ||
    contentAttributes['aria-labelledby'] !== undefined;

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' && !hasAccessibleName) {
      console.warn(
        '[CodeEditor] CodeEditorContent has no accessible name. Pass `aria-label` or `aria-labelledby`.',
      );
    }
  }, [hasAccessibleName]);

  const fallbackRows =
    handle === null
      ? buildFallbackRows(options.value, options.startingLineNumber, options.maxHeight)
      : null;
  const fallbackGutters = fallbackGuttersFor(options);
  const hasGutter =
    lineNumbers || fallbackGutters.stick || fallbackGutters.folds || fallbackGutters.prefix;
  const isDiff = options.original !== undefined;

  return (
    <div
      {...wrapperProps}
      ref={ref}
      data-slot='code-editor-content'
      data-testid={testId}
      data-ds-suppress-parent-click=''
      className={cn(codeEditorContentVariants(), className)}
    >
      {fallbackRows && (
        <pre
          data-testid={fallbackTestId}
          aria-busy={loadFailed ? 'false' : 'true'}
          className={codeEditorFallbackVariants()}
        >
          {hasGutter && (
            <span
              aria-hidden='true'
              data-testid={fallbackGuttersTestId}
              className={codeEditorFallbackGuttersVariants()}
            >
              {fallbackGutters.stick && (
                <span className={codeEditorFallbackGutterVariants({ column: 'stick' })} />
              )}
              {lineNumbers && (
                <span className={codeEditorFallbackGutterVariants({ column: 'lineNumbers' })}>
                  {fallbackRows.map(row => (
                    <span key={row.number} className={codeEditorFallbackLineVariants()}>
                      {row.number}
                    </span>
                  ))}
                </span>
              )}
              {fallbackGutters.folds && (
                <span className={codeEditorFallbackGutterVariants({ column: 'folds' })} />
              )}
              {fallbackGutters.prefix && (
                <span className={codeEditorFallbackGutterVariants({ column: 'prefix' })}>
                  {fallbackRows.map(row => (
                    <span key={row.number} className={codeEditorFallbackLineVariants()}>
                      {isDiff ? null : options.lines[row.number]?.prefix}
                    </span>
                  ))}
                  {/* Diff prefixes (`+` / `-`) come from the engine: reserve one character. */}
                  {isDiff && <span className='invisible h-0 overflow-hidden'>+</span>}
                </span>
              )}
            </span>
          )}
          <code className={codeEditorFallbackCodeVariants({ hasGutter })}>
            {fallbackRows.map(row => (
              <span
                key={row.number}
                className={codeEditorFallbackLineVariants({ wrapLines: options.wrapLines })}
              >
                {row.text}
              </span>
            ))}
          </code>
        </pre>
      )}
      <div ref={hostRef} className={codeEditorHostVariants()} />
      <PortalOutlet registry={registry} />
    </div>
  );
};

CodeEditorContent.displayName = 'CodeEditorContent';
