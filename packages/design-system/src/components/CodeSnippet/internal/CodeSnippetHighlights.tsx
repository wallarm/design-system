import type { FC } from 'react';
import { cn } from '../../../utils/cn';
import { useCodeSnippet } from '../hooks';
import { LINE_COLOR_STYLES, SIZE_LINE_HEIGHT_CLASSES } from '../lib/lineStyles';
import { VirtualizedItems } from './VirtualizedItems';

/** Internal component for rendering highlight backgrounds */
export const CodeSnippetHighlights: FC = () => {
  const { visibleDisplayItems, lines, size } = useCodeSnippet();
  const lineHeightClass = SIZE_LINE_HEIGHT_CLASSES[size];

  const renderItem = (item: (typeof visibleDisplayItems)[number]) => {
    if (item.type === 'fold-summary') {
      return <div key={`fold-${item.fold.id}`} className={lineHeightClass} />;
    }
    const lineConfig = lines.get(item.lineNumber);
    const colorStyles = lineConfig?.color ? LINE_COLOR_STYLES[lineConfig.color] : null;

    return <div key={item.lineNumber} className={cn(lineHeightClass, colorStyles?.bg)} />;
  };

  return (
    <div
      data-slot='code-snippet-highlights'
      className='absolute inset-0 z-0 flex flex-col py-8 pointer-events-none'
      aria-hidden='true'
    >
      <VirtualizedItems visibleDisplayItems={visibleDisplayItems} renderItem={renderItem} />
    </div>
  );
};

CodeSnippetHighlights.displayName = 'CodeSnippetHighlights';
