import {
  Children,
  type FC,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type Ref,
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

export type CodeSnippetContentProps = HTMLAttributes<HTMLDivElement> & {
  ref?: Ref<HTMLDivElement>;
  /**
   * @deprecated Native scrolling is always enabled; this prop is a no-op.
   */
  nativeScroll?: boolean;
};

const isLineNumbers = (child: ReturnType<typeof Children.toArray>[number]): child is ReactElement =>
  isValidElement(child) &&
  typeof child.type !== 'string' &&
  'displayName' in child.type &&
  child.type.displayName === 'CodeSnippetLineNumbers';

export const CodeSnippetContent: FC<CodeSnippetContentProps> = ({
  className,
  children,
  // oxlint-disable-next-line typescript/no-deprecated -- Consume the compatibility prop so it never reaches the DOM.
  nativeScroll: _nativeScroll,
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
  const lineNumbersElement = childrenArray.find(isLineNumbers);
  const otherChildren = childrenArray.filter(child => !isLineNumbers(child));

  const hasLineNumbers = Boolean(lineNumbersElement);
  const needsGutterElements = hasHighlights || hasLineNumbers || hasAnyPrefix || hasFolds;
  // When wrapLines is true, render gutter elements (color stick, line numbers, prefix) inline with each code line
  const useInlineGutter = wrapLines && needsGutterElements;
  // Gutter column only needed when NOT wrapping
  const hasGutter = !wrapLines && needsGutterElements;

  // Override context to enable inline gutter and line numbers when wrapping
  const overriddenContext = {
    ...context,
    inlineGutter: useInlineGutter,
    showLineNumbers: hasLineNumbers,
  };

  const innerContent = (
    <div className='relative inline-flex min-w-full py-8'>
      {/* Background highlights only shown when not wrapping (separate column) */}
      {!wrapLines && hasHighlights && <CodeSnippetHighlights />}
      {hasGutter && (
        <div
          data-slot='code-snippet-gutter'
          className='sticky left-0 z-20 -my-8 mr-8 flex shrink-0 py-8 [contain:paint] code-snippet-bg'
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
          'relative z-10 flex min-w-0 flex-1',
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

  return (
    <div
      data-slot='code-snippet-content'
      data-testid={testId}
      className={cn(
        'min-h-0 scroll-fade-xy overscroll-x-none focus-visible:ring-3 focus-visible:ring-focus-primary focus-visible:outline-none focus-visible:ring-inset',
        wrapLines ? 'overflow-x-hidden overflow-y-auto' : 'overflow-auto',
        className,
      )}
      {...props}
    >
      {innerContent}
    </div>
  );
};

CodeSnippetContent.displayName = 'CodeSnippetContent';
