import { type MouseEvent, useRef, useState } from 'react';

import { createFocusRecovery } from '@wallarm-org/behaviors';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import { buttonRecipe, cn } from '../../../../recipes';

// The example of the "createFocusRecovery" page: rows that delete themselves, and focus that goes
// to the row that takes the deleted one's place.

const meta = {
  title: 'Behaviors/Examples/Behaviors/Focus and keys/createFocusRecovery',
  tags: ['!dev', '!autodocs'],
} satisfies Meta;

export default meta;

const INITIAL = ['Alerts', 'Billing', 'Integrations', 'Members', 'Tokens'];

/** Tab to a Delete button and press Enter: the row goes, and focus lands on the Delete button of the row that took its place, or of the last row. */
export const DeleteRows: StoryFn = () => {
  const listRef = useRef<HTMLUListElement>(null);
  const [rows, setRows] = useState(INITIAL);
  // oxlint-disable-next-line react/refs -- the ref is read in fallback, after a row is deleted, never during render
  const [recovery] = useState(() =>
    createFocusRecovery<{ index: number }>({
      fallback: lost => {
        const buttons = listRef.current?.querySelectorAll<HTMLElement>('button') ?? [];
        return buttons[Math.min(lost.props.index, buttons.length - 1)];
      },
    }),
  );
  const bindRow = (row: string, index: number) => (el: HTMLButtonElement | null) =>
    el ? recovery.bind(el, { key: row, props: { index } }) : undefined;
  const handleDelete = (event: MouseEvent<HTMLButtonElement>) => {
    const { row } = event.currentTarget.dataset;
    setRows(current => current.filter(name => name !== row));
  };
  const handleReset = () => setRows(INITIAL);
  return (
    <div data-testid='create-focus-recovery-rows'>
      <ul ref={listRef} className='flex flex-col gap-4'>
        {rows.map((row, index) => (
          <li
            key={row}
            className='flex items-center justify-between gap-12 text-sm text-text-primary'
          >
            {row}
            <button
              ref={bindRow(row, index)}
              type='button'
              data-row={row}
              className={buttonRecipe({ variant: 'ghost', color: 'neutral' })}
              onClick={handleDelete}
            >
              Delete {row}
            </button>
          </li>
        ))}
      </ul>
      <button
        type='button'
        className={cn(buttonRecipe({ variant: 'outline', color: 'neutral' }), 'mt-12')}
        onClick={handleReset}
      >
        Reset
      </button>
    </div>
  );
};
