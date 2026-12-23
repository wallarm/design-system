import type { ButtonHTMLAttributes, FC, Ref } from 'react';
import { type TestableProps, useTestId } from '../../../utils/testId';
import { buttonClick } from '../../lib/buttonClick';
import { AgentGlyph } from '../AgentGlyph';
import { Button, type ButtonProps } from '../Button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../Tooltip';

export interface ChatTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>,
    TestableProps {
  ref?: Ref<HTMLButtonElement>;
  /** Tooltip text and accessible name. */
  label?: string;
}

// The lab TooltipTrigger's `data-state` wins over its child's (behaviors `mergeProps`); Ark's child
// props win. So, as the DS, an outer trigger's state (a `DrawerTrigger asChild` drawer, open) is put
// back after the tooltip's, and the ghost button keeps its open look (as the lab MessageAction).
// `data-state` is no declared prop: an outer trigger's `asChild` passes it in.
const stateOf = (props: object) =>
  'data-state' in props && typeof props['data-state'] === 'string'
    ? props['data-state']
    : undefined;

const StatefulButton: FC<ButtonProps & { outerState?: string }> = ({ outerState, ...props }) => (
  <Button {...props} data-state={outerState ?? stateOf(props)} />
);

/**
 * The app-header button that opens Wally: the DS `ChatTrigger` on the lab Tooltip and Button. The
 * tooltip anchors to the button node, not to an id, so an outer `DrawerTrigger asChild` (which sets
 * its own id) needs no `ids` (the DS shares the id with Ark through `ids={{ trigger }}`).
 *
 * The lab Button's kernel owns the `<button>`'s `data-slot` (`button`), so the DS `chat-trigger`
 * slot is not passed (as the lab `MessageAction`); no DS class reads it.
 */
export const ChatTrigger: FC<ChatTriggerProps> = ({
  ref,
  label = 'Ask Wally',
  'data-testid': testIdProp,
  onClick,
  ...rest
}) => {
  const testId = useTestId('trigger', testIdProp);
  const outerState = stateOf(rest);

  return (
    <Tooltip data-testid={testId}>
      <TooltipTrigger asChild>
        <StatefulButton
          variant='ghost'
          color='neutral'
          size='small'
          aria-label={label}
          type='button'
          {...rest}
          onClick={buttonClick(onClick)}
          outerState={outerState}
          ref={ref}
          data-testid={testId}
        >
          {/* Wally's character, not the brand mark: the wally-button is a character place (WDS-205) */}
          <AgentGlyph
            agent='wally'
            size={24}
            align='box'
            data-testid={testId && `${testId}--icon`}
          />
        </StatefulButton>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
};

ChatTrigger.displayName = 'ChatTrigger';
