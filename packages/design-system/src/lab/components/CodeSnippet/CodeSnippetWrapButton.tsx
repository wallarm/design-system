import type { FC, MouseEvent, Ref } from 'react';

import { useCodeSnippetFrame } from '../../../components/CodeSnippet/hooks';
import { WrapText } from '../../../icons/WrapText';
import { useTestId } from '../../../utils/testId';
import { ToggleButton, type ToggleButtonProps } from '../ToggleButton';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export type CodeSnippetWrapButtonProps = Omit<ToggleButtonProps, 'children'> & {
  ref?: Ref<HTMLButtonElement>;
};

export const CodeSnippetWrapButton: FC<CodeSnippetWrapButtonProps> = ({
  onToggle,
  ref,
  ...props
}) => {
  const testId = useTestId('wrap-button');
  const { wrapLines, setWrapLines } = useCodeSnippetFrame();

  const handleToggle = (
    active: boolean,
    event: MouseEvent<HTMLButtonElement> | Event | undefined,
  ) => {
    setWrapLines(active);
    onToggle?.(active, event);
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <ToggleButton
          ref={ref}
          variant='ghost'
          color='neutral'
          size='small'
          active={wrapLines}
          aria-label='Toggle line wrapping'
          data-testid={testId}
          {...props}
          onToggle={handleToggle}
        >
          <WrapText />
        </ToggleButton>
      </TooltipTrigger>
      <TooltipContent>{wrapLines ? 'Unwrap lines' : 'Wrap lines'}</TooltipContent>
    </Tooltip>
  );
};

CodeSnippetWrapButton.displayName = 'CodeSnippetWrapButton';
