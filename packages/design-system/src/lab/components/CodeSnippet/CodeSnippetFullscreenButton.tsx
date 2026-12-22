import type { FC, MouseEvent, Ref } from 'react';
import type { ButtonActionDetails } from '@wallarm-org/behaviors';
import { useCodeSnippetFrame } from '../../../components/CodeSnippet/hooks';
import { Kbd } from '../../../components/Kbd';
import { Maximize } from '../../../icons/Maximize';
import { Minimize } from '../../../icons/Minimize';
import { useTestId } from '../../../utils/testId';
import { Button, type ButtonProps } from '../Button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export type CodeSnippetFullscreenButtonProps = Omit<ButtonProps, 'children'> & {
  ref?: Ref<HTMLButtonElement>;
};

// The lab Button's `onClick` may take the press details too; they are handed on.
type Handler = (event: MouseEvent<HTMLButtonElement>, details?: ButtonActionDetails) => unknown;

export const CodeSnippetFullscreenButton: FC<CodeSnippetFullscreenButtonProps> = ({
  onClick,
  ref,
  ...props
}) => {
  const testId = useTestId('fullscreen-button');
  const { isFullscreen, setIsFullscreen } = useCodeSnippetFrame();

  const handleClick: Handler = (event, details) => {
    setIsFullscreen(!isFullscreen);
    (onClick as Handler | undefined)?.(event, details);
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          variant='ghost'
          color='neutral'
          size='small'
          aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
          data-testid={testId}
          {...props}
          onClick={handleClick}
        >
          {isFullscreen ? <Minimize /> : <Maximize />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {isFullscreen ? (
          <>
            Exit full screen &nbsp;<Kbd>ESC</Kbd>
          </>
        ) : (
          'Enter full screen'
        )}
      </TooltipContent>
    </Tooltip>
  );
};

CodeSnippetFullscreenButton.displayName = 'CodeSnippetFullscreenButton';
