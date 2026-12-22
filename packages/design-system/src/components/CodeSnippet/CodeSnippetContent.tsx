import {
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type Ref,
  useMemo,
} from 'react';
import { cn } from '../../utils/cn';
import { TestIdProvider, useTestId } from '../../utils/testId';
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaScrollbar,
  ScrollAreaViewport,
} from '../ScrollArea';
import { CodeSnippetContext } from './CodeSnippetContext';
import { useCodeSnippet } from './hooks';
import { CodeSnippetHighlights } from './internal/CodeSnippetHighlights';
import { ColorStickColumn } from './internal/ColorStickColumn';
import { FoldColumn } from './internal/FoldColumn';
import { PrefixColumn } from './internal/PrefixColumn';
import { VirtualizedCodeContainer } from './internal/VirtualizedCodeContainer';
import { SIZE_LINE_HEIGHT_CLASSES } from './lib/lineStyles';

export type CodeSnippetContentProps = HTMLAttributes<HTMLDivElement> & {
  ref?: Ref<HTMLDivElement>;
  /**
   * Use native browser scroll instead of ScrollArea.
   * @temporary This is a temporary prop while ScrollArea is unstable.
   * @default false
   */
  nativeScroll?: boolean;
  /**
   * Enable virtual scrolling for large code blocks.
   * When true, only lines in the viewport (plus overscan) are rendered to the DOM,
   * significantly improving performance for code blocks with hundreds or thousands of lines.
   *
   * The component must have a bounded height (e.g. `className="h-[400px]"` or a flex
   * parent that constrains it) so the scroll container knows its viewport size.
   *
   * Implicitly enables native browser scrolling (overrides `nativeScroll`).
   *
   * **Trade-offs** (accepted for large code blocks):
   * - Browser find-in-page (Ctrl+F) only matches mounted lines.
   * - Select-all copies only the visible window, not the full code.
   * - Screen readers enumerate only the mounted items.
   * - A focused fold toggle loses focus when its line scrolls out of the DOM.
   *
   * @default false
   */
  virtualized?: boolean;
};

export const CodeSnippetContent: FC<CodeSnippetContentProps> = ({
  className,
  children,
  nativeScroll = false,
  virtualized = false,
  ...props
}) => {
  const testId = useTestId('content');
  // ScrollArea wraps items in its own TestIdProvider (scoped to ScrollArea's data-testid,
  // which is unset here) — that lets ScrollAreaContent inherit the outer cascade and produce
  // a duplicate `--content` testid.  Reset the context for ScrollArea internals and
  // re-establish it explicitly for the actual code children (same pattern as DropdownMenuContent).
  const cascadeBase = useTestId();
  const context = useCodeSnippet();
  const { wrapLines, lines, visibleDisplayItems, folds, size, isFullscreen } = context;

  const hasFolds = folds.length > 0;
  const hasHighlights = Array.from(lines.values()).some(config => config.color != null);
  const hasAnyPrefix = Array.from(lines.values()).some(config => config.prefix != null);
  const lineHeightClass = SIZE_LINE_HEIGHT_CLASSES[size];

  // Separate line numbers from other children
  const childrenArray = Children.toArray(children);
  const lineNumbersElement = childrenArray.find(
    (child): child is ReactElement =>
      isValidElement(child) &&
      (child.type as { displayName?: string })?.displayName === 'CodeSnippetLineNumbers',
  );
  const otherChildren = childrenArray.filter(
    child =>
      !isValidElement(child) ||
      (child.type as { displayName?: string })?.displayName !== 'CodeSnippetLineNumbers',
  );

  const hasLineNumbers = Boolean(lineNumbersElement);
  const needsGutterElements = hasHighlights || hasLineNumbers || hasAnyPrefix || hasFolds;
  // When wrapLines is true, render gutter elements (color stick, line numbers, prefix) inline with each code line
  const useInlineGutter = wrapLines && needsGutterElements;
  // Gutter column only needed when NOT wrapping
  const hasGutter = !wrapLines && needsGutterElements;

  // Override context to enable inline gutter and line numbers when wrapping
  const overriddenContext = useMemo(
    () => ({
      ...context,
      inlineGutter: useInlineGutter,
      showLineNumbers: hasLineNumbers,
    }),
    [context, useInlineGutter, hasLineNumbers],
  );

  const innerContent = (
    <div className='relative inline-flex min-w-full py-8'>
      {/* Background highlights only shown when not wrapping (separate column) */}
      {!wrapLines && hasHighlights && <CodeSnippetHighlights />}
      {hasGutter && (
        <div
          data-slot='code-snippet-gutter'
          className='sticky left-0 z-20 flex shrink-0 py-8 -my-8 mr-8 code-snippet-bg [contain:paint]'
        >
          {hasHighlights && (
            <ColorStickColumn
              visibleDisplayItems={visibleDisplayItems}
              lines={lines}
              lineHeightClass={lineHeightClass}
            />
          )}
          {lineNumbersElement}
          {hasFolds && <FoldColumn />}
          {hasAnyPrefix && (
            <PrefixColumn
              visibleDisplayItems={visibleDisplayItems}
              lines={lines}
              lineHeightClass={lineHeightClass}
            />
          )}
        </div>
      )}
      <div
        className={cn(
          'relative z-10 flex flex-1 min-w-0',
          !useInlineGutter && 'pr-12',
          !hasGutter && !useInlineGutter && 'pl-12',
        )}
      >
        <CodeSnippetContext.Provider value={overriddenContext}>
          {otherChildren}
        </CodeSnippetContext.Provider>
      </div>
    </div>
  );

  // Virtualized mode uses native scrolling — the outer div itself is the scroll
  // container. This avoids the CSS height chain issue where `max-height` on the
  // outer div doesn't propagate through the ScrollArea's `height: 100%` chain
  // (Root → Viewport → Content), which would prevent Ark UI from detecting overflow.
  if (virtualized) {
    return (
      <div
        data-slot='code-snippet-content'
        data-testid={testId}
        className={cn(
          'min-h-0 overflow-auto overscroll-none',
          className,
          // In fullscreen the flex parent (fixed inset-16, flex-col) constrains
          // height, so override any consumer max-height and fill remaining space.
          isFullscreen && 'flex-1 max-h-[none]',
        )}
        {...props}
      >
        <VirtualizedCodeContainer>{innerContent}</VirtualizedCodeContainer>
      </div>
    );
  }

  if (nativeScroll) {
    return (
      <div
        data-slot='code-snippet-content'
        data-testid={testId}
        className={cn(
          'min-h-0 overscroll-none',
          wrapLines ? 'overflow-y-auto overflow-x-hidden' : 'overflow-auto',
          className,
        )}
        {...props}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <div
      data-slot='code-snippet-content'
      data-testid={testId}
      className={cn(
        'min-h-0',
        '[&_[data-part=viewport]]:overscroll-none',
        // overflow:clip doesn't create a scroll container, so wheel events pass through to the page
        '[&_[data-part=viewport]:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip',
        className,
      )}
      {...props}
    >
      <TestIdProvider value={undefined}>
        <ScrollArea>
          <ScrollAreaViewport>
            <ScrollAreaContent>
              <TestIdProvider value={cascadeBase}>{innerContent}</TestIdProvider>
            </ScrollAreaContent>
          </ScrollAreaViewport>
          <ScrollAreaScrollbar orientation='horizontal' />
          <ScrollAreaScrollbar orientation='vertical' />
          <ScrollAreaCorner />
        </ScrollArea>
      </TestIdProvider>
    </div>
  );
};

CodeSnippetContent.displayName = 'CodeSnippetContent';
