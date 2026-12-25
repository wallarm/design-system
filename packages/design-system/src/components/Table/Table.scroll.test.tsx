import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { createTableColumnHelper } from './lib';
import { Table } from './Table';
interface Item {
  id: string;
  name: string;
}
const helper = createTableColumnHelper<Item>();
const columns = [helper.accessor('name', { header: 'Name' })];
const data = [{ id: 'one', name: 'One' }];
describe('Table scrolling', () => {
  it('keeps the container viewport id and places consumer content outside the mask', () => {
    render(
      <Table data-testid='table' data={data} columns={columns}>
        <button data-testid='action'>Action</button>
      </Table>,
    );
    const viewport = screen.getByTestId('table--container--viewport');
    // Scrollbars drawn over the table: a native one takes a strip beside the header.
    expect(viewport).toHaveAttribute('data-scope', 'scroll-area');
    expect(viewport).toHaveClass('overscroll-x-contain');
    expect(viewport).not.toHaveClass('scroll-fade-xy');
    expect(screen.getAllByTestId('table--scrollbar')).toHaveLength(2);
    expect(viewport).toHaveAttribute('tabindex', '-1');
    expect(viewport).toHaveAttribute('data-table-scroll-container');
    expect(viewport).not.toContainElement(screen.getByTestId('action'));
    expect(screen.getByTestId('table--container')).toContainElement(screen.getByTestId('action'));
    expect(screen.getByTestId('table--head-cell')).toHaveTextContent('Name');
  });
  it('keeps window scrolling unmasked and consumer content outside the viewport', () => {
    render(
      <Table data-testid='table' data={data} columns={columns} virtualized='window'>
        <button data-testid='action'>Action</button>
      </Table>,
    );
    const viewport = screen.getByTestId('table--window--viewport');
    expect(viewport).toHaveClass('overflow-x-auto', 'overflow-y-hidden');
    expect(viewport).not.toHaveClass('scroll-fade-x', 'scroll-fade-xy');
    expect(viewport).not.toContainElement(screen.getByTestId('action'));
    expect(screen.getByTestId('table--window')).toHaveAttribute('role', 'table');
  });
});
