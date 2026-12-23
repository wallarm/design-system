import type { ButtonHTMLAttributes, FC, MouseEvent, Ref } from 'react';
import { useConversationInternal } from '../../../components/Conversation/ConversationContext';
import { conversationScrollButtonVariants } from '../../../components/Conversation/classes';
import { ArrowDown } from '../../../icons';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { buttonClick } from '../../lib/buttonClick';
import { Button } from '../Button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export interface ConversationScrollButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
  /** Accessible name and tooltip. Default 'Scroll to latest message'. */
  label?: string;
}

/**
 * The scroll-to-latest button: the DS `ConversationScrollButton` on the lab Tooltip and Button.
 * Shown only while the reader is scrolled up; a click scrolls to the bottom and hands focus to the
 * end of the log. The tooltip anchors to the button node, so no fallback id is minted for Ark `ids`:
 * an `id` passed lands on the button as is.
 *
 * The lab Button's kernel owns the `<button>`'s `data-slot` (`button`), so the DS
 * `conversation-scroll-button` slot is not passed (as the lab `ChatTrigger`); no DS class reads it.
 */
export const ConversationScrollButton: FC<ConversationScrollButtonProps> = ({
  ref,
  label = 'Scroll to latest message',
  onClick,
  'data-testid': testIdProp,
  ...props
}) => {
  const { isAtBottom, scrollToBottom, scrollEl } = useConversationInternal(
    'ConversationScrollButton',
  );
  const testId = useTestId('scroll-button', testIdProp);

  // After every hook: no Tab stop while pinned.
  if (isAtBottom) return null;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    scrollToBottom('smooth');
    // The button unmounts at the bottom: keep focus off <body>. The log's last child is
    // ConversationContent's end marker, so the next Tab moves on past the thread.
    const end = scrollEl?.lastElementChild;
    (end instanceof HTMLElement ? end : scrollEl)?.focus({ preventScroll: true });
  };

  return (
    <div
      data-slot='conversation-scroll-button-anchor'
      className={conversationScrollButtonVariants()}
    >
      <Tooltip data-testid={testId}>
        <TooltipTrigger asChild>
          <Button
            type='button'
            aria-label={label}
            {...props}
            ref={ref}
            variant='outline'
            color='neutral'
            size='small'
            data-testid={testId}
            onClick={buttonClick(handleClick)}
          >
            <ArrowDown />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </div>
  );
};

ConversationScrollButton.displayName = 'ConversationScrollButton';
