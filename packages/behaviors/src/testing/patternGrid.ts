// A grid, data or layout (APG grid): cells in rows, one tab stop, and keys that
// move focus between cells in two dimensions. Arrows don't wrap here, which the
// APG requires of a data grid and leaves to a layout grid.
import { describe, isDisabledElement, isRtl, withRole } from './aria';
import { type Composite, checkTabStop, currentItem, enter } from './composite';
import { arrowsFor, findWidget, type PatternContext, requireName } from './patternContext';

const CELLS = ['gridcell', 'columnheader', 'rowheader'];

/** Grid: a name, cells in rows, one tab stop, arrows, Home and End in a row, Control+Home and End. */
async function grid(context: PatternContext) {
  const box = findWidget(context, ['grid']);
  if (!box) {
    context.problem(context.root, "has no element with role grid, so it isn't a grid.");
    return;
  }
  context.watch(box);
  requireName(context, box, 'grid');
  const rows = () =>
    withRole(box, ['row'])
      .map(row => withRole(row, CELLS))
      .filter(cells => cells.length);
  for (const cell of withRole(box, CELLS)) {
    if (!cell.closest('[role=row]')) {
      context.problem(
        cell,
        'sits in no row; a cell is owned by an element with role row (APG grid).',
      );
    }
  }
  const composite: Composite = {
    container: box,
    items: () => rows().flat(),
    noun: 'cell',
    source: 'grid',
  };
  const cells = composite.items();
  if (!cells.length) {
    context.problem(box, 'owns no cell; its rows hold gridcell elements (APG grid).');
    return;
  }
  checkTabStop(
    context,
    composite,
    cells.some(cell => !isDisabledElement(cell)),
  );
  if (cells.length < 2) {
    return;
  }
  const start = await enter(context, composite);
  const { next: right, previous: left } = arrowsFor('horizontal', isRtl(box));
  const at = (row: number, column: number) => rows()[row]?.[column];
  // Each key from the cell it starts on, to the cell it reaches, or the same cell past an edge.
  const expect = async (key: string, target: Element | undefined, where: string) => {
    const from = currentItem(context, composite);
    await context.press(key);
    const to = currentItem(context, composite);
    const allowed = target ?? from;
    if (to && to === allowed) return;
    context.problem(
      from ?? box,
      `${key} should move focus to ${where}, ${describe(allowed)}, but ${to ? (to === from ? 'focus stayed' : `focus went to ${describe(to)}`) : 'focus left the cells'} (APG grid).`,
    );
  };
  const all = rows();
  const lastRow = all.length - 1;
  await expect('Control+Home', at(0, 0), 'the first cell in the grid');
  await expect(right, at(0, 1), 'the cell to the right');
  await expect('ArrowDown', at(1, 1) ?? at(1, 0), 'the cell below');
  await expect(left, at(1, 0), 'the cell to the left');
  await expect('ArrowUp', at(0, 0), 'the cell above');
  await expect('End', at(0, (all[0]?.length ?? 1) - 1), 'the last cell in the row');
  await expect('Home', at(0, 0), 'the first cell in the row');
  await expect(
    'Control+End',
    at(lastRow, (all[lastRow]?.length ?? 1) - 1),
    'the last cell in the grid',
  );
  // Back to the tab stop it started on: a row at a time, then a cell at a time.
  if (!start) return;
  const [row, column] = (() => {
    const index = rows().findIndex(cells => cells.includes(start));
    return [index, rows()[index]?.indexOf(start) ?? 0];
  })();
  await context.press('Control+Home');
  for (let step = 0; step < row; step++) await context.press('ArrowDown');
  for (let step = 0; step < column; step++) await context.press(right);
}

export { grid };
