import type { FC, HTMLAttributes, Ref } from 'react';
import { useTestId } from '../../utils/testId';
import { useCodeSnippet } from './hooks';
import { CodeContent, CodeLine, FoldSummary, TokenizedCodeLine } from './internal';
import { useVirtualized } from './internal/VirtualizedContext';
import { VirtualizedSpacer } from './internal/VirtualizedSpacer';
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
    if (isLoading || !tokens) {
      const line = code.split('\n')[item.index] ?? '';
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
    const lineTokens = tokens[item.index];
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

  if (virtualized) {
    const { virtualItems, totalSize, scrollMargin, measureElement } = virtualized;
    const topHeight = (virtualItems[0]?.start ?? 0) - scrollMargin;
    const bottomHeight =
      totalSize + scrollMargin - (virtualItems[virtualItems.length - 1]?.end ?? 0);

    return (
      <CodeContent wrapLines={wrapLines} className={className} {...props} data-testid={testId}>
        <VirtualizedSpacer height={topHeight} />
        {virtualItems.map(vi => {
          const item = visibleDisplayItems[vi.index];
          if (!item) return null;
          return (
            <div key={vi.key} data-index={vi.index} ref={measureElement}>
              {renderItem(item)}
            </div>
          );
        })}
        <VirtualizedSpacer height={bottomHeight} />
      </CodeContent>
    );
  }

  return (
    <CodeContent wrapLines={wrapLines} className={className} {...props} data-testid={testId}>
      {visibleDisplayItems.map(item => renderItem(item))}
    </CodeContent>
  );
};

CodeSnippetCode.displayName = 'CodeSnippetCode';
