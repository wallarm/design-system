import {
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type Ref,
  useMemo,
} from 'react';
import { CodeSnippetContext } from '../../../components/CodeSnippet/CodeSnippetContext';
import { useCodeSnippet } from '../../../components/CodeSnippet/hooks';
import { CodeSnippetHighlights } from '../../../components/CodeSnippet/internal/CodeSnippetHighlights';
import { ColorStickColumn } from '../../../components/CodeSnippet/internal/ColorStickColumn';
import { FoldColumn } from '../../../components/CodeSnippet/internal/FoldColumn';
import { PrefixColumn } from '../../../components/CodeSnippet/internal/PrefixColumn';
import { SIZE_LINE_HEIGHT_CLASSES } from '../../../components/CodeSnippet/lib/lineStyles';
import { cn } from '../../../utils/cn';
import { useTestId } from '../../../utils/testId';
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollAreaScrollbar,
  ScrollAreaViewport,
} from '../ScrollArea';

export type CodeSnippetContentProps = HTMLAttributes<HTMLDivElement> & {
  ref?: Ref<HTMLDivElement>;
  /**
   * Use native browser scroll instead of ScrollArea.
   * @temporary This is a temporary prop while ScrollArea is unstable.
   * @default false
   */
  nativeScroll?: boolean;
};

export const CodeSnippetContent: FC<CodeSnippetContentProps> = ({
  className,
  children,
  nativeScroll = false,
  ...props
}) => {
  const testId = useTestId('content');
  const context = useCodeSnippet();
  const { wrapLines, lines, visibleDisplayItems, folds, size } = context;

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
      className={cn('min-h-0', className)}
      {...props}
    >
      <ScrollArea>
        {/* The DS content's `[data-part=viewport]` rules, on the viewport itself. overflow:clip
            doesn't create a scroll container, so wheel events pass through to the page. */}
        <ScrollAreaViewport className='overscroll-none [&:not([data-overflow-x]):not([data-overflow-y])]:!overflow-clip'>
          <ScrollAreaContent>{innerContent}</ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar orientation='horizontal' />
        <ScrollAreaScrollbar orientation='vertical' />
        <ScrollAreaCorner />
      </ScrollArea>
    </div>
  );
};

CodeSnippetContent.displayName = 'CodeSnippetContent';
