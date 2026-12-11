import type { FC, MouseEvent } from 'react';
import { SelectRetryTrigger } from '@wallarm-org/behaviors/react';
import { Button } from '../../../components/Button';
import { LevelErrorRow } from '../../lib/listStatus';

// The Retry button unmounts as the level loads again: keep the focus in the list (FilterCascade
// drops it to the body, E2).
const keepFocus = (event: MouseEvent<HTMLButtonElement>) => {
  event.currentTarget.closest<HTMLElement>('[role=listbox]')?.focus({ preventScroll: true });
};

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
}) => (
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
