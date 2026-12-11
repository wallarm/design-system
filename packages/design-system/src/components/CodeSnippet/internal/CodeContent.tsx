import type { CSSProperties, FC, HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../../utils/cn';

export type CodeContentProps = HTMLAttributes<HTMLPreElement> & {
  wrapLines: boolean;
  children: ReactNode;
  /**
   * Minimum width for the `<code>` element in `ch` units.
   * Used in virtualized + no-wrap mode to preserve horizontal scroll width
   * even when the longest line is not currently mounted.
   */
  minCodeWidthCh?: number;
};

/** Renders the code container */
export const CodeContent: FC<CodeContentProps> = ({
  wrapLines,
  className,
  children,
  minCodeWidthCh,
  ...props
}) => {
  const codeStyle: CSSProperties | undefined = minCodeWidthCh
    ? { minWidth: `${minCodeWidthCh}ch` }
    : undefined;

  return (
    <pre
      data-slot='code-snippet-code'
      className={cn('flex-1 min-w-0', wrapLines && 'whitespace-pre-wrap break-all', className)}
      {...props}
    >
      <code style={codeStyle}>{children}</code>
    </pre>
  );
};
