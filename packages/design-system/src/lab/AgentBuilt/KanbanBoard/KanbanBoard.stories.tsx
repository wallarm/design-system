import { useState } from 'react';

import type { Meta, StoryFn } from 'storybook-react-rsbuild';

import {
  KanbanBoard,
  KanbanCard,
  type KanbanChangeDetails,
  KanbanColumn,
  KanbanColumnTitle,
  type KanbanValue,
} from './index';

const meta = {
  title: 'Behaviors/Agent-built/KanbanBoard',
  component: KanbanBoard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A board of columns people move cards between, built on `createTransfer` from `@wallarm-org/behaviors` and styled with the DS recipes. Each column is a listbox of option cards and the whole board is one tab stop: arrows move focus (Left and Right skip empty columns). Space or Enter picks the focused card up; then Up and Down carry it in its column, Home and End to its ends, Left and Right to the next column, Space or Enter drops it, and Escape or Tab puts it back. A pointer drags a card once it travels 3 pixels: a copy follows the pointer, the card waits as a dashed slot where it would land, its column lights up, and a drag near the edge of the board scrolls it; Escape puts it back. The board shows each step as a draft and `onValueChange` fires once, on the drop. Screen readers hear the pickup, each step ("Card, Column, position N of M") and where it landed. Column order is the key order of `value`.',
      },
    },
  },
} satisfies Meta<typeof KanbanBoard>;

export default meta;

const COLUMNS: Record<string, string> = {
  new: 'New',
  triage: 'In triage',
  fixed: 'Fixed',
};
const INCIDENTS: Record<string, string> = {
  sqli: 'SQL injection on /login',
  xss: 'Reflected XSS in search',
  bola: 'BOLA on /orders/{id}',
  ssrf: 'SSRF via webhook URL',
  creds: 'Credential stuffing burst',
};
const BOARD: KanbanValue = {
  new: ['sqli', 'xss', 'creds'],
  triage: ['bola'],
  fixed: ['ssrf'],
};

/**
 * Incident triage: the board is controlled and the last move shows below it, one per drop. Each
 * column renders its cards from a function, so a move shows the card where it would land.
 */
export const Basic: StoryFn<typeof meta> = () => {
  const [board, setBoard] = useState(BOARD);
  const renderColumn = (column: string) => (cards: string[]) => (
    <>
      <KanbanColumnTitle>{COLUMNS[column]}</KanbanColumnTitle>
      {cards.map(card => (
        <KanbanCard key={card} value={card}>
          {INCIDENTS[card]}
        </KanbanCard>
      ))}
    </>
  );
  const [last, setLast] = useState('');
  const handleValueChange = (next: KanbanValue, details: KanbanChangeDetails) => {
    setBoard(next);
    setLast(`${INCIDENTS[details.card]} to ${COLUMNS[details.to.column]} by ${details.reason}`);
  };
  return (
    <div className='flex flex-col gap-12'>
      <KanbanBoard
        aria-label='Incident triage'
        value={board}
        onValueChange={handleValueChange}
        data-testid='kanban-board'
      >
        {Object.keys(board).map(column => (
          <KanbanColumn key={column} value={column}>
            {renderColumn(column)}
          </KanbanColumn>
        ))}
      </KanbanBoard>
      <p className='text-sm text-text-secondary' data-testid='kanban-board--last'>
        {last ? `Moved ${last}` : 'No moves yet'}
      </p>
    </div>
  );
};

/** Uncontrolled: `defaultValue` sets the board and each column renders its cards from a function. */
export const Uncontrolled: StoryFn<typeof meta> = () => {
  const renderColumn = (column: string) => (cards: string[]) => (
    <>
      <KanbanColumnTitle>{COLUMNS[column]}</KanbanColumnTitle>
      {cards.map(card => (
        <KanbanCard key={card} value={card}>
          {INCIDENTS[card]}
        </KanbanCard>
      ))}
    </>
  );
  return (
    <KanbanBoard aria-label='Incident triage' defaultValue={BOARD} data-testid='kanban-board'>
      {Object.keys(COLUMNS).map(column => (
        <KanbanColumn key={column} value={column}>
          {renderColumn(column)}
        </KanbanColumn>
      ))}
    </KanbanBoard>
  );
};

/** An empty column: focus skips it, but a carried or dragged card still lands in it. */
export const EmptyColumn: StoryFn<typeof meta> = () => {
  const renderColumn = (column: string) => (cards: string[]) => (
    <>
      <KanbanColumnTitle>{COLUMNS[column]}</KanbanColumnTitle>
      {cards.map(card => (
        <KanbanCard key={card} value={card}>
          {INCIDENTS[card]}
        </KanbanCard>
      ))}
    </>
  );
  return (
    <KanbanBoard
      aria-label='Incident triage'
      defaultValue={{ new: ['sqli', 'xss'], triage: [], fixed: ['ssrf'] }}
      data-testid='kanban-board'
    >
      {Object.keys(COLUMNS).map(column => (
        <KanbanColumn key={column} value={column}>
          {renderColumn(column)}
        </KanbanColumn>
      ))}
    </KanbanBoard>
  );
};

/** Right to left: columns run from the right, and Left and Right swap, for focus and a carried card. */
export const RightToLeft: StoryFn<typeof meta> = () => {
  const renderColumn = (column: string) => (cards: string[]) => (
    <>
      <KanbanColumnTitle>{COLUMNS[column]}</KanbanColumnTitle>
      {cards.map(card => (
        <KanbanCard key={card} value={card}>
          {INCIDENTS[card]}
        </KanbanCard>
      ))}
    </>
  );
  return (
    <div dir='rtl'>
      <KanbanBoard aria-label='Incident triage' defaultValue={BOARD} data-testid='kanban-board'>
        {Object.keys(COLUMNS).map(column => (
          <KanbanColumn key={column} value={column}>
            {renderColumn(column)}
          </KanbanColumn>
        ))}
      </KanbanBoard>
    </div>
  );
};
