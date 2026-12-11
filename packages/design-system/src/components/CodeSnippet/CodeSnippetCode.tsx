import type { FC, HTMLAttributes, Ref } from 'react';
import { useTestId } from '../../utils/testId';
import { useCodeSnippet } from './hooks';
import { CodeContent, CodeLine, FoldSummary, TokenizedCodeLine } from './internal';
import { useVirtualized } from './internal/VirtualizedContext';
import { VirtualizedItems } from './internal/VirtualizedItems';
import type { DisplayItem } from './lib/foldUtils';
import { SIZE_LINE_HEIGHT_CLASSES } from './lib/lineStyles';
import { splitTextByRanges } from './lib/lineUtils';

export type CodeSnippetCodeProps = HTMLAttributes<HTMLPreElement> & {
  ref?: Ref<HTMLPreElement>;
};

export const CodeSnippetCode: FC<CodeSnippetCodeProps> = ({ className, ...props }) => {
  const testId = useTestId('code');
  const {
    code,
    tokens,
    isLoading,
    wrapLines,
    lines,
    size,
    inlineGutter,
    showLineNumbers,
    visibleDisplayItems,
    folds,
    foldByStartLine,
    collapsedFolds,
    toggleFold,
  } = useCodeSnippet();

  const lineHeightClass = SIZE_LINE_HEIGHT_CLASSES[size];
  const hasFolds = folds.length > 0;
  const virtualized = useVirtualized();

  // Split once outside renderItem to avoid O(n²) per-line splitting
  const codeLines = isLoading || !tokens ? code.split('\n') : undefined;

  // In virtualized + no-wrap mode, only mounted lines are in the DOM, so the
  // scroll width would jump as lines mount/unmount. Reserve the full width by
  // computing the longest line's character count upfront.
  const minCodeWidthCh =
    virtualized && !wrapLines
      ? (codeLines ?? code.split('\n')).reduce((max, line) => Math.max(max, line.length), 0)
      : undefined;

  const getFoldProps = (lineNumber: number) => {
    if (!inlineGutter || !hasFolds) return {};
    const fold = foldByStartLine.get(lineNumber);
    return {
      fold,
      isFoldCollapsed: fold ? collapsedFolds.has(fold.id) : undefined,
      onFoldToggle: fold ? () => toggleFold(fold.id) : undefined,
      hasFolds: true,
    };
  };

  const renderFoldSummary = (item: Extract<DisplayItem, { type: 'fold-summary' }>) => (
    <CodeLine
      key={`fold-${item.fold.id}`}
      lineConfig={undefined}
      lineHeightClass={lineHeightClass}
      showInlineGutter={inlineGutter}
      lineNumber={showLineNumbers ? item.fold.startLine : undefined}
      fold={inlineGutter ? item.fold : undefined}
      isFoldCollapsed={inlineGutter || undefined}
      onFoldToggle={inlineGutter ? () => toggleFold(item.fold.id) : undefined}
      hasFolds={inlineGutter && hasFolds}
    >
      <FoldSummary
        fold={item.fold}
        lineCount={item.lineCount}
        onToggle={() => toggleFold(item.fold.id)}
      />
    </CodeLine>
  );

  const renderItem = (item: DisplayItem) => {
    if (item.type === 'fold-summary') return renderFoldSummary(item);

    // Plain text fallback while loading or before tokens are ready
    if (codeLines) {
      const line = codeLines[item.index] ?? '';
      const lineConfig = lines.get(item.lineNumber);
      const ranges = lineConfig?.ranges;
      const hasRanges = ranges && ranges.length > 0;

      return (
        <CodeLine
          key={item.lineNumber}
          lineConfig={lineConfig}
          lineHeightClass={lineHeightClass}
          showInlineGutter={inlineGutter}
          lineNumber={showLineNumbers ? item.lineNumber : undefined}
          {...getFoldProps(item.lineNumber)}
        >
          {hasRanges
            ? splitTextByRanges(line, ranges, lineConfig?.color).map((segment, i) => (
                <span key={i} className={segment.rangeColor}>
                  {segment.content}
                </span>
              ))
            : line}
        </CodeLine>
      );
    }

    // Tokenized (syntax-highlighted) line
    const lineTokens = tokens?.[item.index];
    if (!lineTokens) return null;
    return (
      <TokenizedCodeLine
        key={item.lineNumber}
        tokens={lineTokens}
        lineConfig={lines.get(item.lineNumber)}
        lineHeightClass={lineHeightClass}
        showInlineGutter={inlineGutter}
        lineNumber={showLineNumbers ? item.lineNumber : undefined}
        {...getFoldProps(item.lineNumber)}
      />
    );
  };

  return (
    <CodeContent
      wrapLines={wrapLines}
      className={className}
      {...props}
      data-testid={testId}
      minCodeWidthCh={minCodeWidthCh}
    >
      <VirtualizedItems
        visibleDisplayItems={visibleDisplayItems}
        renderItem={(item, vi) => {
          const rendered = renderItem(item);
          if (!vi || !virtualized?.measureElement) return rendered;
          return (
            <div key={vi.key} data-index={vi.index} ref={virtualized.measureElement}>
              {rendered}
            </div>
          );
        }}
      />
    </CodeContent>
  );
};

CodeSnippetCode.displayName = 'CodeSnippetCode';
