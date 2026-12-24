import type { FC, MouseEvent } from 'react';

import { SelectRetryTrigger, useSelectState } from '@wallarm-org/behaviors/react';

import { Button } from '../../../components/Button';
import { LevelErrorRow } from '../../lib/listStatus';

// The list's id: the button may sit in a panel outside it.
const listId = (_state: unknown, api: { contentId(): string }) => api.contentId();

interface LevelErrorProps {
  /** `select-level-…` under a level's parent row, `select-…` after the top list's last row. */
  slot: string;
  'data-testid'?: string;
  /** The failed level's branch; none for the top list's failed page (`onLoadMore` again). */
  parent?: string;
  /** The Retry button's `data-testid`. */
  retryTestId?: string;
}

/** @internal FilterCascadeLevel's error row: `Couldn’t load` and a ghost Retry. */
export const LevelError: FC<LevelErrorProps> = ({
  slot,
  parent,
  retryTestId,
  'data-testid': testId,
}) => {
  const list = useSelectState(listId);
  // The Retry button unmounts as the level loads again: keep the focus in the list (FilterCascade
  // drops it to the body, E2).
  const keepFocus = (event: MouseEvent<HTMLButtonElement>) => {
    if (list) {
      event.currentTarget.ownerDocument.getElementById(list)?.focus({ preventScroll: true });
    }
  };
  return (
    <LevelErrorRow slot={slot} data-testid={testId}>
      <SelectRetryTrigger parent={parent} asChild>
        <Button
          variant='ghost'
          color='neutral'
          size='small'
          data-testid={retryTestId}
          onClick={keepFocus}
        >
          Retry
        </Button>
      </SelectRetryTrigger>
    </LevelErrorRow>
  );
};
