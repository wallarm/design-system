import { useState } from 'react';

import { expect, it, rs } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createTableColumnHelper } from './lib';
import { Table } from './Table';

interface Row {
  id: string;
  name: string;
  score: number;
}
const data: Row[] = [{ id: '1', name: 'A', score: 1 }];
const helper = createTableColumnHelper<Row>();
const columns = [
  helper.accessor('name', { header: 'Name', size: 180 }),
  helper.accessor('score', { header: 'Score', size: 150, minSize: 100, maxSize: 200 }),
  helper.accessor('id', { header: 'Id' }),
];

it.each(['{Enter}', ' '])('keeps %s on the resize separator out of column dragging', async key => {
  const user = userEvent.setup();
  const onOrder = rs.fn();
  const keyEvents = rs.fn();
  const Harness = () => {
    const [sizing, setSizing] = useState({});
    const [order, setOrder] = useState<string[]>([]);
    return (
      <Table
        data={data}
        columns={columns}
        columnSizing={sizing}
        onColumnSizingChange={setSizing}
        columnOrder={order}
        onColumnOrderChange={updater => {
          onOrder(updater);
          setOrder(updater);
        }}
        data-testid='table'
      />
    );
  };
  document.addEventListener('keydown', keyEvents);
  const { unmount } = render(<Harness />);
  const handle = screen.getByRole('separator', { name: 'Resize Score column' });
  handle.focus();
  await user.keyboard(key);
  expect(keyEvents).toHaveBeenCalled();
  expect(
    Array.from(document.querySelectorAll('[aria-live]')).some(node =>
      node.textContent?.includes('picked up'),
    ),
  ).toBe(false);
  await user.keyboard('{ArrowRight}');
  expect(handle).toHaveAttribute('aria-valuenow', '160');
  await user.keyboard('{Home}');
  expect(handle).toHaveAttribute('aria-valuenow', '100');
  await user.keyboard('{End}');
  expect(handle).toHaveAttribute('aria-valuenow', '200');
  expect(onOrder).not.toHaveBeenCalled();
  unmount();
  document.removeEventListener('keydown', keyEvents);
});
