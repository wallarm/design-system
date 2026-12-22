import {
  Children,
  type ComponentProps,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Table, type TableColumnDef } from '@wallarm-org/design-system/Table';

interface Row {
  id: string;
  cells: ReactNode[];
}

const kids = (node: ReactNode): ReactElement<{ children?: ReactNode }>[] =>
  Children.toArray(node).filter((child): child is ReactElement<{ children?: ReactNode }> =>
    isValidElement(child),
  );

/** A Markdown table as rows of cells: every row of every section (`thead`, `tbody`), in order. */
const rowsOf = (table: ReactNode): ReactNode[][] =>
  kids(table).flatMap(section =>
    kids(section.props.children).map(row => kids(row.props.children).map(c => c.props.children)),
  );

/**
 * A table written in Markdown, drawn with the design system's Table in its plainest form: a
 * header row and rows of cells. No sorting, resizing, pinning or column menu; columns share the
 * width of the text column and long cells wrap.
 */
export function DocTable({ children }: ComponentProps<'table'>) {
  const [head = [], ...body] = rowsOf(children);
  const columns: TableColumnDef<Row>[] = head.map((label, i) => ({
    id: `c${i}`,
    header: () => label,
    cell: ({ row }) => row.original.cells[i] ?? null,
    enableSorting: false,
    enableResizing: false,
    enableColumnPinning: false,
    enableHiding: false,
  }));
  const data: Row[] = body.map((cells, i) => ({ id: String(i), cells }));
  return (
    <div className='rp-not-doc' data-slot='doc-table'>
      <Table data={data} columns={columns} getRowId={row => row.id} />
    </div>
  );
}
