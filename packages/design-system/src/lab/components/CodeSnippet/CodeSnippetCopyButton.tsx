import type { FC, Ref } from 'react';

import { useCodeSnippetFrame } from '../../../components/CodeSnippet/hooks';
import { useTestId } from '../../../utils/testId';
import { Button, type ButtonProps } from '../Button';
import { Copyable, CopyableIcon } from '../Copyable';

export type CodeSnippetCopyButtonProps = Omit<ButtonProps, 'children'> & {
  ref?: Ref<HTMLButtonElement>;
};

export const CodeSnippetCopyButton: FC<CodeSnippetCopyButtonProps> = ({ ref, ...props }) => {
  const testId = useTestId('copy-button');
  const { getCode, notifyCopied } = useCodeSnippetFrame();

  return (
    <Copyable text={getCode} onCopied={notifyCopied} tooltip>
      <Button
        ref={ref}
        variant='ghost'
        color='neutral'
        size='small'
        aria-label='Copy code'
        data-testid={testId}
        {...props}
      >
        <CopyableIcon />
      </Button>
    </Copyable>
  );
};

CodeSnippetCopyButton.displayName = 'CodeSnippetCopyButton';
